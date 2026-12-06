# Guangyu Hou’s academic website

This Jekyll site publishes my research interests, publications, projects, and blog. The Projects page groups workshop contributions, independent study, and research and agent projects. [Visit the website](https://gy-hou.github.io/).

## Preview locally

Use Ruby with Bundler, Node.js and npm. Install ImageMagick with WebP support to generate responsive photographs. The site falls back to the original photo when derivatives are unavailable.

```sh
bundle install
npm ci
npm run build:particles
bundle exec jekyll serve --host 127.0.0.1 --port 4817
```

Open the [local homepage](http://127.0.0.1:4817/). Reading pages use V4 by default. It places up to 18 floating dots in clear space around the content, or eight on phones. On wider screens, it adds particles to the margins and evolving shapes wherever a margin is at least 140px wide. The pause control works on phones and desktops and remembers the choice across pages. Readers who prefer reduced motion see a static background.

To compare backgrounds locally, open the [preview toolbar](http://127.0.0.1:4817/?particlePreview=1). Select V4, A, B or off. Internal reading links carry that selection during the comparison. Normal site navigation uses clean URLs.

Edit the default and particle settings in [the presets](_scripts/home-particles/particle-presets.mjs). Run `npm run build:particles` after editing the particle sources. The build verifies the vendored component, CSS and license against [the source lock](_scripts/home-particles/particle-source-lock.json).

To review empty project sections, create a temporary YAML file outside the repository containing `preview_empty_projects: true` and append `--config _config.yml,/path/to/preview.yml` to the serve command.

## Update the site

| Content                            | Where to edit                                                                                                                                                                                                                                             |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Biography, education, and portrait | Edit both biographies and the portrait in [the homepage settings](_pages/about.md). Education labels and other bilingual interface text live in [the homepage translations](_data/homepage.yml).                                                          |
| Workshop or project                | Add Markdown under `_projects/`. Use `layout: project`, bilingual titles and descriptions, and the contribution, result, and status fields. Pick a category from [the section list](_data/project_sections.yml). Lower `importance` numbers appear first. |
| Independent study                  | Add a project with category `independent-study`. The section and home-page link appear when the first entry is published.                                                                                                                                 |
| Publication                        | Add a BibTeX entry to [papers.bib](_bibliography/papers.bib). Use `selected={true}` for the home page. Locally hosted manuscripts go in `assets/pdf/`.                                                                                                    |
| Blog or news                       | Write blog posts in `_posts/`, inline announcements in `_inline_news/`, and standalone news articles in `_news/`. The announcement date is the date displayed to readers.                                                                                 |
| Academic assistant                 | Keep [the public facts index](assets/ai/academic-assistant-index.md) in sync when changing research, projects or publications.                                                                                                                            |

The EN / 中文 switch remembers the reader’s choice across pages. For a blog post, set `title` and `description` for the English listing, `title_zh` and `description_zh` for the Chinese listing, and `body_language` (`en` or `zh`) for the original text. Put project translations and preview credit or source links in the project entry. Optional project previews use a 16:10 frame and show the complete image. Publication summaries and verified original titles live in [\_data/publication_translations.yml](_data/publication_translations.yml), alongside the citation source in [\_bibliography/papers.bib](_bibliography/papers.bib).

## Verify and publish

The sitemap includes canonical pages and standalone articles. Set `last_modified_at` in front matter when you can document a substantive revision. It is optional.

```sh
node --test bin/tests/chat-widget.test.cjs worker/test/contact.test.mjs
npm run build:particles
JEKYLL_ENV=production bundle exec jekyll build
npm run purge:css
bundle exec ruby bin/tests/site-output.rb _site
```

The output check expects generated WebP variants. The [Pages workflow](.github/workflows/deploy.yml) builds and checks the static site on pull requests and deploys eligible branch changes. One Cloudflare Worker handles assistant questions and contact messages. [Worker setup and tests](worker/README.md) cover the mail service, recipient, spam protection, and delivery limits. Only the public Worker URL and Turnstile site key belong in the site configuration. Updating public facts only requires updating the index.

Originally built on [al-folio](https://github.com/alshedivat/al-folio). See the [license](LICENSE) for attribution.
