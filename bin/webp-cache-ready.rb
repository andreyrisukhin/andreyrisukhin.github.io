#!/usr/bin/env ruby
# frozen_string_literal: true

# Exits 0 if every responsive WebP variant expected by _plugins/responsive-webp.rb
# is already present in the WebP cache, or 1 if any variant needs ImageMagick `convert`.
require "digest"
require "yaml"

config = YAML.safe_load_file("_config.yml", aliases: true) || {}
cfg = config["imagemagick"] || {}
exit 0 unless cfg["enabled"]

cache_dir = ENV["WEBP_CACHE_DIR"].to_s.strip
cache_dir = File.join(Dir.home, ".cache", "andreyrisukhin-webp") if cache_dir.empty?

input_dirs = Array(cfg["input_directories"])
input_formats = Array(cfg["input_formats"]).map(&:downcase)
widths = Array(cfg["widths"])
output_formats = cfg["output_formats"] || {}
exit 0 if output_formats.empty? || input_dirs.empty?

checked = 0
input_dirs.each do |dir|
  Dir[File.join(dir, "**", "*.*")].sort.each do |src|
    ext = File.extname(src).downcase
    next unless input_formats.include?(ext)

    digest = Digest::SHA256.file(src).hexdigest
    output_formats.each do |fmt_ext, flags|
      widths.each do |edge|
        cache_key = Digest::SHA256.hexdigest("#{digest}|#{fmt_ext}|#{flags}|#{edge}")
        cache_path = File.join(cache_dir, "#{cache_key}.#{fmt_ext}")
        exit 1 unless File.file?(cache_path)
        checked += 1
      end
    end
  end
end

puts "WebP cache complete (#{checked} variants cached, 0 misses); skipping ImageMagick install"
exit 0
