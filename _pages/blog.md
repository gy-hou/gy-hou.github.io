---
layout: default
permalink: /blog/
title: blog
title_zh: 博客
nav: true
nav_order: 1
pagination:
  enabled: true
  collection: posts
  permalink: /page/:num/
  per_page: 5
  sort_field: date
  sort_reverse: true
  trail:
    before: 1 # The number of links before the current page
    after: 3 # The number of links after the current page
---

<div class="post">

{% assign blog_name_size = site.blog_name | size %}
{% assign blog_description_size = site.blog_description | size %}

{% if blog_name_size > 0 or blog_description_size > 0 %}

  <header class="post-header header-bar">
    <h1 class="post-title">{% include bilingual.liquid en=site.blog_name zh='X 笔记' %}</h1>
    <p class="post-description">{% include bilingual.liquid en=site.blog_description zh='技术笔记、行业观察与新想法' %}</p>
  </header>
  {% endif %}

{% assign featured_posts = site.posts | where: "featured", "true" %}
{% if featured_posts.size > 0 %}

<div class="featured-posts">
{% assign is_even = featured_posts.size | modulo: 2 %}
<div class="row row-cols-1{% if featured_posts.size > 1 %} row-cols-sm-{% if is_even == 0 %}2{% else %}3{% endif %}{% endif %}">
{% for post in featured_posts %}
<div class="col mb-4">
<a href="{{ post.url | relative_url }}">
<div class="card hoverable">
<div class="row g-0">
<div class="col-md-12">
<div class="card-body">
<div class="float-right">
{% include ui_icon.liquid name='pin' %}
</div>
<h3 class="card-title">{% include bilingual.liquid en=post.title zh=post.title_zh %}</h3>
<p class="card-text">{% include bilingual.liquid en=post.description zh=post.description_zh %}</p>

                    {% if post.external_source == blank %}
                      {% assign read_time = post.content | number_of_words | divided_by: 180 | plus: 1 %}
                    {% else %}
                      {% assign read_time = post.feed_content | strip_html | number_of_words | divided_by: 180 | plus: 1 %}
                    {% endif %}
                    {% assign year = post.date | date: "%Y" %}

                    <p class="post-meta">
                      {% if post.body_language %}{% include article_language.liquid original=post.body_language %} &nbsp; &middot; &nbsp; {% endif %}{{ read_time }} {% include bilingual.liquid en='min read' zh='分钟阅读' %} &nbsp; &middot; &nbsp;
                      {% include ui_icon.liquid name='calendar' %} {{ year }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </a>
        </div>
      {% endfor %}
      </div>
    </div>
    <hr>

{% endif %}

  <ul class="post-list">

    {% if page.pagination.enabled %}
      {% assign postlist = paginator.posts %}
    {% else %}
      {% assign postlist = site.posts %}
    {% endif %}

    {% for post in postlist %}

    {% if post.external_source == blank %}
      {% assign read_time = post.content | number_of_words | divided_by: 180 | plus: 1 %}
    {% else %}
      {% assign read_time = post.feed_content | strip_html | number_of_words | divided_by: 180 | plus: 1 %}
    {% endif %}
    {% assign year = post.date | date: "%Y" %}

    <li>

{% if post.thumbnail %}

<div class="row">
          <div class="col-sm-9">
{% endif %}
        <h3>
        {% if post.redirect == blank %}
          <a class="post-title" href="{{ post.url | relative_url }}">{% include bilingual.liquid en=post.title zh=post.title_zh %}</a>
        {% elsif post.redirect contains '://' %}
          <a class="post-title" href="{{ post.redirect }}" target="_blank">{% include bilingual.liquid en=post.title zh=post.title_zh %}</a>
          {% include ui_icon.liquid name='external' %}
        {% else %}
          <a class="post-title" href="{{ post.redirect | relative_url }}">{% include bilingual.liquid en=post.title zh=post.title_zh %}</a>
        {% endif %}
      </h3>
      <p>{% include bilingual.liquid en=post.description zh=post.description_zh %}</p>
      <p class="post-meta">
        {% if post.body_language %}{% include article_language.liquid original=post.body_language %} &nbsp; &middot; &nbsp; {% endif %}{{ read_time }} {% include bilingual.liquid en='min read' zh='分钟阅读' %} &nbsp; &middot; &nbsp;
        {{ post.date | date: '%Y-%m-%d' }}
        {% if post.external_source %}
        &nbsp; &middot; &nbsp; {{ post.external_source }}
        {% endif %}
      </p>
      <p class="post-tags">
        {% include ui_icon.liquid name='calendar' %} {{ year }}
        {% if post.tags.size > 0 %}
          &nbsp; &middot; &nbsp;
          {% for tag in post.tags %}
            {% include tag_label.liquid tag=tag %}
            {% unless forloop.last %}&nbsp;{% endunless %}
          {% endfor %}
        {% endif %}
        {% if post.categories.size > 0 %}
          &nbsp; &middot; &nbsp;
          {% for category in post.categories %}
            {% include tag_label.liquid tag=category %}
            {% unless forloop.last %}&nbsp;{% endunless %}
          {% endfor %}
        {% endif %}
      </p>

{% if post.thumbnail %}

</div>

  <div class="col-sm-3">
    <img class="card-img" src="{{post.thumbnail | relative_url}}" style="object-fit: cover; height: 90%" alt="image">
  </div>
</div>
{% endif %}
    </li>

    {% endfor %}

  </ul>

{% if page.pagination.enabled %}
{% include pagination.liquid %}
{% endif %}

</div>
