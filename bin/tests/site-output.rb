# frozen_string_literal: true

require "json"
require "nokogiri"
require "pathname"
require "uri"
require "yaml"

site = Pathname(ARGV.fetch(0))
home = Nokogiri::HTML(site.join("index.html").read)
abort "Worker files appeared in the public site" if site.join("worker").exist?
abort "Collaboration contact entry missing" unless home.at_css('.home-collaboration a[data-open-contact][href^="mailto:"]')
abort "Assistant binding missing" unless home.at_css('script[data-worker-url][data-public-email]')
# Check the language selector and translation keys on every navigable page.
site.glob("**/*.html").each do |file|
  page = Nokogiri::HTML(file.read)
  next unless page.at_css("#navbar")
  switches = page.css(".home-language [data-language]").map { |button| button["data-language"] }
  abort "Language switch missing on #{file}" unless switches == %w[en zh]
  data = page.at_css("script#home-translations") or abort "Missing translations on #{file}"
  translations = JSON.parse(data.content)
  %w[data-home-text data-home-label data-home-title data-home-placeholder].each do |attribute|
    page.css("[#{attribute}]").each do |node|
      key = node[attribute]
      %w[en zh].each do |language|
        abort "Missing #{language} translation for #{key} on #{file}" if translations.dig(key, language).to_s.strip.empty?
      end
    end
  end
  unless page.at_css('meta[http-equiv="refresh"]')
    abort "Missing shared particle background on #{file}" unless page.css("body > #intro-particles").size == 1
  end
end
contacts = home.css(".home-email-row")
abort "Personal or assistant email missing" unless contacts.size == 2
contacts.each do |row|
  email = row.at_css("[data-copy-email]")["data-copy-email"]
  link = row.at_css("a[href]")
  abort "Email copy button and link disagree" unless link["href"] == "mailto:#{email}" && link.text.strip == email
end
portrait = home.at_css(".profile picture") or abort "Home portrait missing"
fallback = portrait.at_css("img[src][alt]") or abort "Portrait fallback missing"
source = portrait.at_css('source[type="image/webp"]') or abort "WebP variants missing. Check ImageMagick and rebuild."

image_path = ->(url) { site.join(URI.parse(url).path.delete_prefix("/")) }
abort "Missing fallback file" unless image_path.call(fallback["src"]).file?
widths = source["srcset"].split(",").map do |entry|
  url, width = entry.split
  abort "Missing WebP file: #{url}" unless image_path.call(url).file?
  width
end
expected = YAML.safe_load_file("_config.yml").fetch("imagemagick").fetch("widths")
abort "Unexpected portrait widths: #{widths}" unless widths == expected.map { |width| "#{width}w" }

sitemap = Nokogiri::XML(site.join("sitemap.xml").read)
paths = sitemap.xpath("//*[local-name()='loc']").map { |loc| URI.parse(loc.text).path }
retired = %w[/people/ /teaching/ /books/ /_pages/dropdown/]
retired.each do |path|
  abort "Template page still built: #{path}" if site.join(path.delete_prefix("/"), "index.html").file?
end
abort "Template or redirect still in sitemap" unless (paths & (retired + ["/repositories/"])).empty?
redirect = Nokogiri::HTML(site.join("repositories/index.html").read)
abort "Repositories redirect missing" unless redirect.at_css('meta[http-equiv="refresh"]')&.[]("content")&.end_with?("/projects/")

projects = Nokogiri::HTML(site.join("projects/index.html").read)
projects.css(".project-preview img").each do |image|
  abort "Missing project preview: #{image['src']}" unless image_path.call(image["src"]).file?
end
home.css(".project-index a").each do |link|
  id = URI.parse(link["href"]).fragment
  abort "Missing Projects section: #{id}" unless id && projects.at_css("h2##{id}")
end

publications = Nokogiri::HTML(site.join("publications/index.html").read)
[home, publications].each do |page|
  page.css(".paper-list ol.bibliography").each do |list|
    year = list.previous_element
    abort "Publication list missing its year" unless year&.matches?("h2.bibliography") && !year.text.strip.empty?
  end
  page.css(".paper-list button[aria-controls]").each do |button|
    target = page.at_xpath("//*[@id=$id]", nil, id: button["aria-controls"])
    abort "Broken publication disclosure: #{button['aria-controls']}" unless target && target.key?("hidden")
  end
end
if home.at_css(".home-publications")
  selected = home.css(".home-publications .publication-content[id]").map { |paper| paper["id"] }
  catalog = publications.css(".publication-content[id]").map { |paper| paper["id"] }
  abort "Selected publications missing from the catalog" unless (selected - catalog).empty?
end
puts "Verified homepage translations, contacts, portrait variants, routes, project links, and grouped publications."
