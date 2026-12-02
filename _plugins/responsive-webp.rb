# frozen_string_literal: true

require "digest"
require "etc"
require "fileutils"
require "jekyll"
require "open3"
require "shellwords"

module ResponsiveWebp
  LOG_PREFIX = "ResponsiveWebp:"

  class GeneratedFile < Jekyll::StaticFile
    def write(_dest)
      true
    end
  end

  class Generator < Jekyll::Generator
    safe true
    priority :lowest

    def generate(site)
      config = site.config["imagemagick"] || {}
      return unless config["enabled"]

      input_dirs = Array(config["input_directories"])
      input_formats = Array(config["input_formats"]).map(&:downcase)
      widths = Array(config["widths"])
      output_formats = config["output_formats"] || {}
      return if output_formats.empty? || input_dirs.empty?

      FileUtils.mkdir_p(site.dest)
      cache_dir = resolve_cache_dir(site)
      FileUtils.mkdir_p(cache_dir)

      tasks = build_tasks(site, input_dirs, input_formats, output_formats, widths, cache_dir)
      misses = []
      hits = 0

      tasks.each do |task|
        FileUtils.mkdir_p(File.dirname(task[:output]))
        if File.file?(task[:cache])
          link_or_copy(task[:cache], task[:output])
          hits += 1
        else
          misses << task
        end
        rel_dir = File.dirname(task[:output].sub(/\A#{Regexp.escape(site.dest)}/, ""))
        site.static_files << GeneratedFile.new(site, site.dest, rel_dir, File.basename(task[:output]))
      end

      unless misses.empty?
        convert_parallel(misses)
      end

      Jekyll.logger.info(LOG_PREFIX, "#{hits} cached, #{misses.size} generated")
    end

    private

    def resolve_cache_dir(site)
      env_dir = ENV["WEBP_CACHE_DIR"].to_s.strip
      return File.expand_path(env_dir, site.source) unless env_dir.empty?

      File.join(Dir.home, ".cache", "andreyrisukhin-webp")
    end

    def build_tasks(site, input_dirs, input_formats, output_formats, widths, cache_dir)
      tasks = []
      input_dirs.each do |dir|
        full_dir = File.join(site.source, dir)
        Dir[File.join(full_dir, "**", "*.*")].sort.each do |src|
          ext = File.extname(src).downcase
          next unless input_formats.include?(ext)

          digest = Digest::SHA256.file(src).hexdigest
          rel_prefix = File.dirname(src.sub(/\A#{Regexp.escape(site.source)}/, ""))
          base = File.basename(src, File.extname(src))

          output_formats.each do |fmt_ext, flags|
            widths.each do |edge|
              suffix = edge.to_i.zero? ? "" : "-#{edge}"
              out_name = "#{base}#{suffix}.#{fmt_ext}"
              out_path = File.join(site.dest, rel_prefix, out_name)
              cache_key = Digest::SHA256.hexdigest("#{digest}|#{fmt_ext}|#{flags}|#{edge}")
              cache_path = File.join(cache_dir, "#{cache_key}.#{fmt_ext}")
              tasks << {
                input: src,
                output: out_path,
                cache: cache_path,
                fmt: fmt_ext.to_s,
                flags: flags.to_s,
                edge: edge.to_i,
              }
            end
          end
        end
      end
      tasks
    end

    def link_or_copy(src, dst)
      return if File.file?(dst) && File.stat(src).ino == File.stat(dst).ino

      FileUtils.rm_f(dst)
      begin
        File.link(src, dst)
      rescue SystemCallError
        FileUtils.cp(src, dst)
      end
    end

    def convert_parallel(misses)
      workers = [[Etc.nprocessors, 1].max, misses.size].min
      queue = Queue.new
      misses.each { |t| queue << t }
      errors = Queue.new

      threads = Array.new(workers) do
        Thread.new do
          while (task = queue.pop(true) rescue nil)
            tmp = "#{task[:cache]}.tmp.#{Process.pid}.#{Thread.current.object_id}.#{task[:fmt]}"
            cmd = ["convert", task[:input], *Shellwords.split(task[:flags])]
            cmd += ["-resize", "#{task[:edge]}>"] unless task[:edge].zero?
            cmd << "#{task[:fmt]}:#{tmp}"
            _out, err, status = Open3.capture3(*cmd)
            if status.success? && File.file?(tmp)
              File.rename(tmp, task[:cache])
              link_or_copy(task[:cache], task[:output])
            else
              FileUtils.rm_f(tmp)
              errors << "convert failed for #{task[:input]} (#{task[:edge]}): #{err.strip}"
            end
          end
        end
      end

      threads.each(&:join)
      unless errors.empty?
        msgs = []
        msgs << errors.pop until errors.empty?
        raise Jekyll::Errors::FatalException, "#{LOG_PREFIX} #{msgs.first}"
      end
    end
  end
end
