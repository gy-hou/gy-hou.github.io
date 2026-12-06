# frozen_string_literal: true

require "json"
require "jekyll/scholar"

module Jekyll
  # Read the same configured files, query and sorting as the visible bibliography.
  class AcademicBibliography
    include Scholar::Utilities

    def initialize(context)
      @config = Scholar.defaults.dup
      set_context_to(context)
      update_dependency_tree
    end
  end

  class AcademicGraphTag < Liquid::Tag
    def render(context)
      root = context.invoke(:absolute_url, "/")
      canonical = context["canonical_url"]
      name = context["author_name"]
      site = context.registers[:site]
      page = context["page"]
      website = { "@id" => "#{root}#website", "@type" => "WebSite", "name" => context["title"], "url" => root }
      person = { "@id" => "#{root}#person", "@type" => "Person", "name" => name, "url" => root }
      person["alternateName"] = site.data.fetch("homepage").fetch("author_name").fetch("zh")
      github = site.config["github_username"]
      person["sameAs"] = ["https://github.com/#{github}"] unless github.to_s.empty?
      website["author"] = { "@id" => person["@id"] }

      page_node = {
        "@id" => "#{canonical}#webpage", "@type" => "WebPage", "url" => canonical,
        "name" => context["english_page_title"], "description" => context["description"],
        "isPartOf" => { "@id" => website["@id"] }
      }
      graph = [website, person, page_node]

      case page["url"]
      when "/"
        page_node.merge!("@id" => "#{root}#profile-page", "@type" => "ProfilePage", "mainEntity" => { "@id" => person["@id"] })
        page_node["inLanguage"] = page.fetch("biography").keys
        person["knowsAbout"] = site.config.fetch("keywords").split(",").map(&:strip)
        portrait = page.dig("profile", "image")
        person["image"] = context.invoke(:absolute_url, "/assets/img/#{portrait}") if portrait
      when "/publications/"
        translations = site.data.fetch("publication_translations")
        papers = AcademicBibliography.new(context).entries.map do |entry|
          paper_node(entry, translations, person, root, canonical, context)
        end
        list_id = "#{canonical}#papers"
        page_node.merge!("@type" => "CollectionPage", "mainEntity" => { "@id" => list_id })
        items = papers.each_with_index.map { |p, i| { "@type" => "ListItem", "position" => i + 1, "item" => { "@id" => p["@id"] } } }
        graph << { "@id" => list_id, "@type" => "ItemList", "itemListElement" => items }
        graph.concat(papers)
      else
        if page["collection"] == "posts"
          page_node.merge!("@type" => "BlogPosting", "headline" => page["title"], "author" => { "@id" => person["@id"] })
          page_node["inLanguage"] = page["body_language"] if page["body_language"]
        end
      end

      # Prevent an HTML end tag in a title or BibTeX value from closing the script element.
      JSON.generate("@context" => "https://schema.org", "@graph" => graph).gsub("<") { '\u003c' }
    end

    private

    def paper_node(entry, translations, person, root, canonical, context)
      translation = translations.fetch(entry.key, {})
      language = translation["original_language"]
      authors = (entry[:author] || []).map do |author|
        name = author.display_order
        if [person["name"], person["alternateName"]].include?(name)
          { "@id" => person["@id"], "name" => person["name"] }
        else
          { "@type" => "Person", "name" => name }
        end
      end
      paper = {
        "@type" => "ScholarlyArticle", "@id" => "#{root}#paper-#{entry.key}", "url" => "#{canonical}##{entry.key}",
        "name" => entry[:title].to_s, "author" => authors
      }
      paper["inLanguage"] = language if language
      alternate_title = translation["title_en"] || translation["title_zh"]
      paper["alternateName"] = alternate_title if alternate_title
      paper["creativeWorkStatus"] = entry[:note].to_s if entry[:note]

      if entry[:journal]
        container = { "@type" => "Periodical", "name" => entry[:journal].to_s }
        if entry[:volume]
          container = { "@type" => "PublicationVolume", "volumeNumber" => entry[:volume].to_s, "isPartOf" => container }
        end
        if entry[:number]
          container = { "@type" => "PublicationIssue", "issueNumber" => entry[:number].to_s, "isPartOf" => container }
        end
        paper["isPartOf"] = container
        paper["pagination"] = entry[:pages].to_s.gsub("--", "–") if entry[:pages]
        # Use the recorded journal year only for an identified issue with a page range.
        if !entry[:note] && entry[:number] && entry[:pages] && entry[:year]
          paper["datePublished"] = entry[:year].to_s
        end
      elsif entry[:booktitle]
        venue = entry[:booktitle].to_s.gsub("---", "—")
        paper["@reverse"] = { "workFeatured" => { "@type" => "Event", "name" => venue } }
      end

      if entry[:pdf]
        pdf = entry[:pdf].to_s
        pdf = "/assets/pdf/#{pdf}" unless pdf.start_with?("/", "https://", "http://")
        paper["encoding"] = { "@type" => "MediaObject", "encodingFormat" => "application/pdf", "contentUrl" => context.invoke(:absolute_url, pdf) }
      end
      paper
    end
  end
end

Liquid::Template.register_tag("academic_graph", Jekyll::AcademicGraphTag)
