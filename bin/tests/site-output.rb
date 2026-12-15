# frozen_string_literal: true

require "bibtex"
require "json"
require "date"
require "htmlcompressor"
require "liquid"
require "nokogiri"
require "pathname"
require "uri"
require "yaml"

site = Pathname(ARGV.fetch(0))
home = Nokogiri::HTML(site.join("index.html").read)
# Exercise the production compressor even when there are no published Distill posts.
article_template = File.read("_layouts/distill.liquid")[%r{<d-article>.*?</d-article>}m] or abort "Distill article layout missing"
sample_code = "def double(value):\n    return value * 2"
article = Liquid::Template.parse(article_template).render!("content" => "<d-code block>#{sample_code}</d-code>")
minified = Nokogiri::HTML.fragment(HtmlCompressor::Compressor.new.compress(article))
abort "Distill code indentation lost during HTML compression" unless minified.at_css("d-code")&.text == sample_code

unless ENV["JEKYLL_ENV"] == "development"
  %w[local-preview/distill assets/bibliography/2018-12-22-distill.bib].each do |path|
    abort "Distill preview appeared in production: #{path}" if site.join(path).exist?
  end
  %w[index.html notes/index.html feed.xml sitemap.xml assets/js/search-data.js].each do |path|
    index = site.join(path)
    abort "Distill preview linked from #{path}" if index.file? && index.read.include?("/local-preview/distill/")
  end
end
abort "Worker files appeared in the public site" if site.join("worker").exist?
site_config = YAML.safe_load_file("_config.yml")
default_email = site_config.fetch("email")
assistant = home.at_css('script[data-worker-url][data-contact-url][data-public-email]') or abort "Assistant contact settings missing"
if ENV["JEKYLL_ENV"] == "production"
  abort "Incorrect chat endpoint" unless assistant["data-worker-url"] == site_config.dig("assistant", "worker_url").to_s
  abort "Incorrect contact endpoint" unless assistant["data-contact-url"].to_s == site_config.dig("assistant", "contact_url").to_s
end
abort "Assistant email differs from site default" unless assistant["data-public-email"] == default_email
contact_entry = home.at_css(".home-collaboration a[data-open-contact]") or abort "Contact entry missing"
abort "Contact fallback differs from site default" unless contact_entry["href"].split("?").first == "mailto:#{default_email}"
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
abort "Unexpected email choices" unless home.css("#hero-email a").map { |a| a["href"] } == ["mailto:#{default_email}"]
abort "Email copy button differs from site default" unless home.at_css("#hero-email [data-copy-email]")&.[]("data-copy-email") == default_email
abort "Mailbox shown in homepage contacts" if home.css("#hero-email, .collaboration-contact").any? { |part| part.text.match?(/\S+@\S+\.\S+/) }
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

sitemap = Nokogiri::XML(site.join("sitemap.xml").read, &:strict)
entries = sitemap.xpath("/sm:urlset/sm:url", "sm" => "http://www.sitemaps.org/schemas/sitemap/0.9")
abort "Empty sitemap" if entries.empty?
paths = entries.map do |entry|
  loc = entry.at_xpath("./sm:loc", "sm" => "http://www.sitemaps.org/schemas/sitemap/0.9").text
  path = URI.parse(loc).path
  target = image_path.call(loc)
  target = target.join("index.html") if path.end_with?("/")
  abort "Missing sitemap target: #{loc}" unless target.file?
  page = Nokogiri::HTML(target.read)
  abort "Noncanonical sitemap target: #{loc}" unless page.css('link[rel="canonical"]').map { |link| link["href"] } == [loc]
  lastmod = entry.at_xpath("./sm:lastmod", "sm" => "http://www.sitemaps.org/schemas/sitemap/0.9")
  abort "Future sitemap lastmod: #{loc}" if lastmod && DateTime.iso8601(lastmod.text) > DateTime.now
  path
end
abort "Duplicate sitemap target" unless paths.uniq == paths
retired = %w[/people/ /teaching/ /books/ /_pages/dropdown/]
retired.each do |path|
  abort "Template page still built: #{path}" if site.join(path.delete_prefix("/"), "index.html").file?
end
abort "Template or redirect still in sitemap" unless (paths & (retired + ["/repositories/", "/blog/"])).empty?
redirect = Nokogiri::HTML(site.join("repositories/index.html").read)
abort "Repositories redirect missing" unless redirect.at_css('meta[http-equiv="refresh"]')&.[]("content")&.end_with?("/projects/")
blog_redirect = Nokogiri::HTML(site.join("blog/index.html").read)
abort "Blog redirect missing" unless blog_redirect.at_css('meta[http-equiv="refresh"]')&.[]("content")&.end_with?("/notes/")

projects = Nokogiri::HTML(site.join("projects/index.html").read)
projects.css(".project-preview img").each do |image|
  abort "Missing project preview: #{image['src']}" unless image_path.call(image["src"]).file?
end
home.css(".project-index a").each do |link|
  id = URI.parse(link["href"]).fragment
  abort "Missing Projects section: #{id}" unless id && projects.at_css("h2##{id}")
end

publications = Nokogiri::HTML(site.join("publications/index.html").read)
if publications.at_css("#bibsearch")
  status = publications.at_css('#bibsearch-empty[role="status"][hidden]')
  abort "Publication filter status should start empty" unless status && status.text.empty?
end

fields = publications.css("h1.post-title, .paper-list .author, .paper-list .title, .paper-list .paper-status, .paper-list .paper-venue")
fields.each do |field|
  english = field.at_xpath('./*[@data-lang-only="en"]')
  chinese = field.at_xpath('./*[@data-lang-only="zh"]')
  next unless english && chinese
  abort "Missing publication language label" unless english["lang"] == "en" && chinese["lang"] == "zh-CN"
  pair = [english, chinese].map { |node| node.text.strip }.join(" ")
  abort "Publication translations run together" unless field.text.gsub(/[[:space:]]+/, " ").include?(pair.gsub(/[[:space:]]+/, " "))
  abort "Duplicated author separators" if field["class"] == "author" && field.text.match?(/,[[:space:]]*(?:and[[:space:]]*)?、/)
end
[home, publications].each do |page|
  lists = page.css(".paper-list ol.bibliography")
  ids = lists.flat_map do |list|
    heading = list.previous_element
    abort "Expected a year heading before the publication group" unless heading&.matches?("h2.bibliography")
    list.element_children.map do |row|
      records = row.css("div.publication-content[id]")
      abort "Publication list row missing its paper anchor" unless row.name == "li" && records.one? && !records.first["id"].empty?
      abort "Publication is grouped under the wrong year" unless records.first["data-year"] == heading.text.strip
      records.first["id"]
    end
  end
  abort "Empty publication list or duplicate paper anchors" if ids.empty? || ids.uniq != ids
  page.css(".paper-list details").each do |details|
    summary = details.element_children.first
    abort "Publication disclosure missing an accessible summary" unless summary&.name == "summary" && !summary.text.strip.empty?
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
def metadata_graph(document)
  scripts = document.css('head script[type="application/ld+json"]')
  abort "Expected one canonical and one JSON-LD graph" unless document.css('head link[rel="canonical"]').one? && scripts.one?
  JSON.parse(scripts.first.text).fetch("@graph")
end

title = home.css("head title").first&.text
abort "Missing or duplicate homepage title" unless home.css("head title").one? && !title.to_s.empty?
%w[meta[property="og:title"] meta[name="twitter:title"]].each do |selector|
  tags = home.css(selector)
  abort "Homepage #{selector} differs from its title" unless tags.one? && tags.first["content"] == title
end
home_graph = metadata_graph(home)
profile = home_graph.find { |node| node["@type"] == "ProfilePage" } or abort "Missing ProfilePage"
owner = home_graph.find { |node| node["@type"] == "Person" && node["@id"] == profile.dig("mainEntity", "@id") }
abort "ProfilePage.mainEntity does not resolve to a named Person" unless owner && owner["@id"] && owner["name"]

catalog_graph = metadata_graph(publications)
papers = catalog_graph.select { |node| node["@type"] == "ScholarlyArticle" }.to_h { |node| [node.fetch("@id"), node] }
collection = catalog_graph.find { |node| node["@type"] == "CollectionPage" } or abort "Missing CollectionPage"
list = catalog_graph.find { |node| node["@type"] == "ItemList" && node["@id"] == collection.dig("mainEntity", "@id") } or abort "Missing publications ItemList"
listed = list.fetch("itemListElement").map { |item| papers.fetch(item.dig("item", "@id")) }
records = publications.css(".paper-list .publication-content[id]")
catalog_url = publications.at_css('link[rel="canonical"]')["href"]
abort "JSON-LD paper links differ from the rendered list" unless listed.map { |paper| paper["url"] } == records.map { |record| "#{catalog_url}##{record['id']}" }

records.zip(listed).each do |record, paper|
  # When a public BibTeX citation is available, check its complete author order even if the visible byline is shortened.
  citation = record.at_css('[id$="-bibtex"] pre')
  next unless citation
  names = BibTeX.parse(citation.text).entries.fetch(record["id"]).author.map(&:display_order)
  expected = names.map { |name| [owner["name"], owner["alternateName"]].include?(name) ? owner["@id"] : name }
  actual = paper.fetch("author").map { |author| author["@id"] == owner["@id"] ? owner["@id"] : author.fetch("name") }
  abort "JSON-LD authors differ from the displayed citation for #{record['id']}" unless actual == expected
end
puts "Verified homepage translations, contacts, portrait variants, routes, project links, publications, and academic metadata."
