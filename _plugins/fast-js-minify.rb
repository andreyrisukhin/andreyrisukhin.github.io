# frozen_string_literal: true

require "jekyll"
require "open3"

Jekyll::Hooks.register :site, :post_write do |site|
  next unless Jekyll.env == "production"
  next if ENV["SKIP_JS_MINIFY"] == "1"

  script = File.join(site.source, "bin", "minify-js.mjs")
  next unless File.file?(script)

  out, err, status = Open3.capture3("node", script, site.dest)
  if status.success?
    Jekyll.logger.info("FastJSMinify:", out.strip) unless out.strip.empty?
  else
    raise Jekyll::Errors::FatalException, "FastJSMinify failed: #{err.strip} #{out.strip}"
  end
end
