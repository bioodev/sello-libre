![](https://eastondev.com/_astro/20251202-astro-seo-complete-guide.8LMfwJc8_Z20Db6e.webp)

Table of Contents

-   [Introduction](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#introduction)
-   [Why Is Astro Particularly Suited for SEO?](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#why-is-astro-particularly-suited-for-seo)
-   [Astro’s Natural SEO Advantages](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#astros-natural-seo-advantages)
-   [How Does It Compare to Other Frameworks?](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#how-does-it-compare-to-other-frameworks)
-   [Essential Basics - Complete Meta Tag Configuration](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#essential-basics-complete-meta-tag-configuration)
-   [The Core Three: title, description, keywords](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#the-core-three-title-description-keywords)
-   [Open Graph and Twitter Card](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#open-graph-and-twitter-card)
-   [Manage with a Component](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#manage-with-a-component)
-   [Advanced Configuration - Sitemap and Robots.txt](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#advanced-configuration-sitemap-and-robotstxt)
-   [Sitemap: Tell Search Engines What Pages You Have](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#sitemap-tell-search-engines-what-pages-you-have)
-   [Robots.txt: Set Crawling Rules](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#robotstxt-set-crawling-rules)
-   [Special Considerations for Baidu SEO](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#special-considerations-for-baidu-seo)
-   [Submit to Google Search Console](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#submit-to-google-search-console)
-   [Advanced Optimization - Structured Data (JSON-LD)](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#advanced-optimization-structured-data-json-ld)
-   [What Is Structured Data? Why Configure It?](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#what-is-structured-data-why-configure-it)
-   [Implementing JSON-LD in Astro](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#implementing-json-ld-in-astro)
-   [Common Schema Types](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#common-schema-types)
-   [Validation and Testing](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#validation-and-testing)
-   [Performance Optimization Is Also SEO Optimization](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#performance-optimization-is-also-seo-optimization)
-   [Core Web Vitals: Google’s Three Performance Metrics](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#core-web-vitals-googles-three-performance-metrics)
-   [Astro Performance Optimization Tips](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#astro-performance-optimization-tips)
-   [Monitor Performance with Lighthouse](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#monitor-performance-with-lighthouse)
-   [Practical Checklist and Common Issues](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#practical-checklist-and-common-issues)
-   [SEO Configuration Checklist (15 Core Checks)](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#seo-configuration-checklist-15-core-checks)
-   [Common Issue Troubleshooting](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#common-issue-troubleshooting)
-   [Continuous Optimization Recommendations](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#continuous-optimization-recommendations)
-   [Conclusion](https://eastondev.com/blog/en/posts/dev/20251202-astro-seo-complete-guide/#conclusion)

## Introduction

You spent a week building a beautiful blog with Astro, excited to launch it online. Two months later, you search for your article titles on Google and can’t find them even on page three. Opening Google Analytics each day shows single-digit visitor counts. You start wondering: what went wrong?

To be honest, I’ve been there too. When I first migrated from Next.js to Astro, I heard that Astro’s performance was exceptional—loading speeds could be 40% faster than traditional React frameworks, even achieving perfect 100 Lighthouse scores. The site was indeed faster, but search rankings were nowhere to be found. Later I discovered that performance advantages alone weren’t enough—SEO configuration was key.

The good news is that Astro SEO optimization is actually straightforward. In this article, I’ll walk you through configuring a complete SEO strategy for your Astro website, covering essential elements like meta tags, sitemap, robots.txt, and structured data. Each section includes copy-paste-ready code examples. Follow along, and you can complete the basic setup in 30 minutes. Within a week or two, you’ll see your site being indexed in Google Search Console.

98

Lighthouse score (vs 78 before)

来源: Real-world SEO optimization results

## Why Is Astro Particularly Suited for SEO?

Before diving into specific configurations, let’s talk about why I chose Astro for content sites.

### Astro’s Natural SEO Advantages

Astro’s biggest feature is **zero JavaScript by default**. You read that right—zero. It generates your pages as static HTML, so search engine crawlers see pure HTML content without waiting for JS execution to see anything.

This “Islands Architecture” is particularly smart. The page body is static HTML, and only interactive parts (like a like button) load their corresponding JS. This makes first-screen load time incredibly fast, which Google’s crawler loves.

When I used Next.js, even with SSR enabled, the bundled JS files were still quite large. After migrating to Astro, JavaScript size directly decreased by 90%. Lighthouse score jumped from 78 to 98.

### How Does It Compare to Other Frameworks?

Frankly, different frameworks suit different scenarios. Here’s my quick comparison:

**Astro**: Best for content-focused sites like blogs, documentation, and marketing pages. Loading speed is genuinely fast. 2025 data shows Astro usage among developers has grown to 18%.

**Next.js**: Better suited for web applications requiring complex interactions, like admin dashboards and e-commerce sites. If you need extensive client-side state management, Next.js is more appropriate.

**Gatsby**: Also static generation, similar to Astro. But I feel Gatsby’s bundle size is larger, and build speed is slower than Astro.

Real case: a friend’s tech blog migrated from Next.js to Astro, and loading speed improved by about 50%. Google Search Console data showed average time on page increased from 1:20 to 2:10. That’s a noticeable improvement.

Alright, let’s get to the main content. Meta tags are the first step in SEO optimization, and also the most easily overlooked.

### The Core Three: title, description, keywords

When I first started with Astro, I also struggled with meta tag configuration. Looking at a screen full of `<meta>` tags, I had no idea where to start. Later I discovered there are really just three core ones:

**title tag**: This is the most important—the big headline displayed in Google search results. Keep it between 50-60 characters; longer gets truncated. For example, this article’s title is “Complete Guide to Astro Website SEO: From Meta Tags to Search Rankings.”

**description tag**: The gray descriptive text below search results. 120-160 characters, must include core keywords. This is crucial—Google uses click-through rate (CTR) to judge result quality. I’ve seen data showing optimized descriptions can boost CTR by 20-30%.

**keywords tag**: Honestly, this isn’t very important now—Google basically ignores it. But there’s no harm in including it. 3-5 keywords are sufficient.

Configuration in Astro is super simple, just write in the `<head>` section of your `.astro` file:

```
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>const</span><span> title</span><span> =</span><span> "Complete Guide to Astro Website SEO"</span><span>;</span></span>
<span><span>const</span><span> description</span><span> =</span><span> "Step-by-step guide to configuring comprehensive SEO for your Astro website, including meta tags, sitemap, robots.txt, and structured data."</span><span>;</span></span>
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>&lt;</span><span>head</span><span>&gt;</span></span>
<span><span>  &lt;</span><span>title</span><span>&gt;{title}&lt;/</span><span>title</span><span>&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> name</span><span>=</span><span>"description"</span><span> content</span><span>={description} /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> name</span><span>=</span><span>"keywords"</span><span> content</span><span>=</span><span>"Astro SEO, Astro Optimization, meta tags, sitemap"</span><span> /&gt;</span></span>
<span><span>&lt;/</span><span>head</span><span>&gt;</span></span>
```

### Open Graph and Twitter Card

These two are for social media sharing. Have you noticed that when people share article links on WeChat or Twitter, it automatically displays the title, description, and image? That’s what Open Graph (OG) tags do.

Honestly, when I first saw a bunch of `og:xxx` tags, I had no idea which were required. After experimenting, I figured out these are the core ones:

```
<span><span>&lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:title"</span><span> content</span><span>={title} /&gt;</span></span>
<span><span>&lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:description"</span><span> content</span><span>={description} /&gt;</span></span>
<span><span>&lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:image"</span><span> content</span><span>=</span><span>"https://yoursite.com/og-image.jpg"</span><span> /&gt;</span></span>
<span><span>&lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:url"</span><span> content</span><span>=</span><span>"https://yoursite.com/current-page-path"</span><span> /&gt;</span></span>
<span><span>&lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:type"</span><span> content</span><span>=</span><span>"article"</span><span> /&gt;</span></span>
<span></span>
<span><span>&lt;!-- Twitter Card --&gt;</span></span>
<span><span>&lt;</span><span>meta</span><span> name</span><span>=</span><span>"twitter:card"</span><span> content</span><span>=</span><span>"summary_large_image"</span><span> /&gt;</span></span>
<span><span>&lt;</span><span>meta</span><span> name</span><span>=</span><span>"twitter:title"</span><span> content</span><span>={title} /&gt;</span></span>
<span><span>&lt;</span><span>meta</span><span> name</span><span>=</span><span>"twitter:description"</span><span> content</span><span>={description} /&gt;</span></span>
<span><span>&lt;</span><span>meta</span><span> name</span><span>=</span><span>"twitter:image"</span><span> content</span><span>=</span><span>"https://yoursite.com/twitter-image.jpg"</span><span> /&gt;</span></span>
```

**og:image gotcha**: Image dimensions are critical—use 1200x630px. The first time I configured this, I used a small 500x300 image, and WeChat sharing looked really blurry. After changing to 1200x630, the difference was night and day.

### Manage with a Component

Manually writing meta tags for every page is too cumbersome. The smart approach is creating a `BaseHead.astro` component to centrally manage all meta tags.

Create `src/components/BaseHead.astro`:

```
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>interface</span><span> Props</span><span> {</span></span>
<span><span>  title</span><span>:</span><span> string</span><span>;</span></span>
<span><span>  description</span><span>:</span><span> string</span><span>;</span></span>
<span><span>  image</span><span>?:</span><span> string</span><span>;</span></span>
<span><span>}</span></span>
<span></span>
<span><span>const</span><span> { </span><span>title</span><span>, </span><span>description</span><span>, </span><span>image</span><span> =</span><span> "/default-og-image.jpg"</span><span> } </span><span>=</span><span> Astro.props;</span></span>
<span><span>const</span><span> canonicalURL</span><span> =</span><span> new</span><span> URL</span><span>(Astro.url.pathname, Astro.site);</span></span>
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>&lt;</span><span>head</span><span>&gt;</span></span>
<span><span>  &lt;!-- Basic meta --&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> charset</span><span>=</span><span>"utf-8"</span><span> /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> name</span><span>=</span><span>"viewport"</span><span> content</span><span>=</span><span>"width=device-width, initial-scale=1"</span><span> /&gt;</span></span>
<span><span>  &lt;</span><span>link</span><span> rel</span><span>=</span><span>"icon"</span><span> type</span><span>=</span><span>"image/svg+xml"</span><span> href</span><span>=</span><span>"/favicon.svg"</span><span> /&gt;</span></span>
<span></span>
<span><span>  &lt;!-- SEO --&gt;</span></span>
<span><span>  &lt;</span><span>title</span><span>&gt;{title}&lt;/</span><span>title</span><span>&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> name</span><span>=</span><span>"description"</span><span> content</span><span>={description} /&gt;</span></span>
<span><span>  &lt;</span><span>link</span><span> rel</span><span>=</span><span>"canonical"</span><span> href</span><span>={canonicalURL} /&gt;</span></span>
<span></span>
<span><span>  &lt;!-- Open Graph --&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:type"</span><span> content</span><span>=</span><span>"website"</span><span> /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:url"</span><span> content</span><span>={canonicalURL} /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:title"</span><span> content</span><span>={title} /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:description"</span><span> content</span><span>={description} /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> property</span><span>=</span><span>"og:image"</span><span> content</span><span>={</span><span>new</span><span> URL</span><span>(image, Astro.site)} /&gt;</span></span>
<span></span>
<span><span>  &lt;!-- Twitter --&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> name</span><span>=</span><span>"twitter:card"</span><span> content</span><span>=</span><span>"summary_large_image"</span><span> /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> name</span><span>=</span><span>"twitter:title"</span><span> content</span><span>={title} /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> name</span><span>=</span><span>"twitter:description"</span><span> content</span><span>={description} /&gt;</span></span>
<span><span>  &lt;</span><span>meta</span><span> name</span><span>=</span><span>"twitter:image"</span><span> content</span><span>={</span><span>new</span><span> URL</span><span>(image, Astro.site)} /&gt;</span></span>
<span><span>&lt;/</span><span>head</span><span>&gt;</span></span>
```

Then reference it directly in your page files:

```
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>import</span><span> BaseHead </span><span>from</span><span> '../components/BaseHead.astro'</span><span>;</span></span>
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>&lt;</span><span>html</span><span>&gt;</span></span>
<span><span>  &lt;</span><span>BaseHead</span></span>
<span><span>    title</span><span>=</span><span>"My Article Title"</span></span>
<span><span>    description</span><span>=</span><span>"Article description"</span></span>
<span><span>    image</span><span>=</span><span>"/my-article-cover.jpg"</span></span>
<span><span>  /&gt;</span></span>
<span><span>  &lt;</span><span>body</span><span>&gt;</span></span>
<span><span>    &lt;!-- Page content --&gt;</span></span>
<span><span>  &lt;/</span><span>body</span><span>&gt;</span></span>
<span><span>&lt;/</span><span>html</span><span>&gt;</span></span>
```

If you manage blog posts with Content Collections, you can automatically extract title and description from frontmatter, making it even more convenient. Each new article automatically has meta tags configured.

## Advanced Configuration - Sitemap and Robots.txt

After configuring meta tags, the next step is letting Google find your site. This requires sitemap and robots.txt.

### Sitemap: Tell Search Engines What Pages You Have

A sitemap is an XML file listing all your site’s pages. When Google’s crawler sees this file, it knows which pages to crawl. Data shows that configuring a sitemap can reduce search engine indexing time by about 50%.

Actually, sitemap configuration is super simple. Astro provides the official `@astrojs/sitemap` plugin—one command and you’re done:

```
<span><span>npx</span><span> astro</span><span> add</span><span> sitemap</span></span>
```

Running this command automatically modifies your `astro.config.mjs` file to add sitemap configuration. After configuration, it looks roughly like this:

```
<span><span>import</span><span> { defineConfig } </span><span>from</span><span> 'astro/config'</span><span>;</span></span>
<span><span>import</span><span> sitemap </span><span>from</span><span> '@astrojs/sitemap'</span><span>;</span></span>
<span></span>
<span><span>export</span><span> default</span><span> defineConfig</span><span>({</span></span>
<span><span>  site: </span><span>'https://yoursite.com'</span><span>,  </span><span>// Remember to change to your domain</span></span>
<span><span>  integrations: [</span><span>sitemap</span><span>()],</span></span>
<span><span>});</span></span>
```

**Important**: You must configure the `site` field, otherwise sitemap won’t generate. This is a pitfall I encountered—the first time I forgot to configure `site`, the build kept failing.

After configuration, run `npm run build` and Astro generates `sitemap-0.xml` and `sitemap-index.xml` files in the `dist/` directory. If your site has particularly many pages (over 50,000), it automatically splits into multiple sitemap files.

Don’t forget to add a sitemap link in your site’s `<head>`:

```
<span><span>&lt;</span><span>link</span><span> rel</span><span>=</span><span>"sitemap"</span><span> href</span><span>=</span><span>"/sitemap-index.xml"</span><span> /&gt;</span></span>
```

### Robots.txt: Set Crawling Rules

Robots.txt tells search engines which pages can be crawled and which can’t. For example, you definitely don’t want your admin or test pages indexed by Google.

There are three methods to configure robots.txt. I recommend the simplest first method:

**Method 1: Static File (Recommended for Beginners)**

Create a `robots.txt` file directly in the `public/` directory:

```
<span><span>User-agent: *</span></span>
<span><span>Allow: /</span></span>
<span><span></span></span>
<span><span>Sitemap: https://yoursite.com/sitemap-index.xml</span></span>
```

This configuration means: allow all search engines to crawl all pages, sitemap is at this address.

If you want to prohibit certain paths, add `Disallow` rules:

```
<span><span>User-agent: *</span></span>
<span><span>Allow: /</span></span>
<span><span>Disallow: /admin/</span></span>
<span><span>Disallow: /test/</span></span>
<span><span></span></span>
<span><span>Sitemap: https://yoursite.com/sitemap-index.xml</span></span>
```

**Method 2: Dynamic Generation**

If you want to reuse the `site` configuration from `astro.config.mjs`, create `src/pages/robots.txt.ts`:

```
<span><span>import</span><span> type</span><span> { APIRoute } </span><span>from</span><span> 'astro'</span><span>;</span></span>
<span></span>
<span><span>const</span><span> robotsTxt</span><span> =</span><span> `</span></span>
<span><span>User-agent: *</span></span>
<span><span>Allow: /</span></span>
<span></span>
<span><span>Sitemap: ${</span><span>import</span><span>.</span><span>meta</span><span>.</span><span>env</span><span>.</span><span>SITE</span><span>}/sitemap-index.xml</span></span>
<span><span>`</span><span>.</span><span>trim</span><span>();</span></span>
<span></span>
<span><span>export</span><span> const</span><span> GET</span><span>:</span><span> APIRoute</span><span> =</span><span> () </span><span>=&gt;</span><span> {</span></span>
<span><span>  return</span><span> new</span><span> Response</span><span>(robotsTxt, {</span></span>
<span><span>    headers: { </span><span>'Content-Type'</span><span>: </span><span>'text/plain'</span><span> },</span></span>
<span><span>  });</span></span>
<span><span>};</span></span>
```

**Method 3: Use Plugin**

If you don’t want to write it manually, there’s an `astro-robots-txt` plugin:

```
<span><span>npm</span><span> install</span><span> astro-robots-txt</span></span>
```

Then add configuration to `astro.config.mjs`:

```
<span><span>import</span><span> robotsTxt </span><span>from</span><span> 'astro-robots-txt'</span><span>;</span></span>
<span></span>
<span><span>export</span><span> default</span><span> defineConfig</span><span>({</span></span>
<span><span>  site: </span><span>'https://yoursite.com'</span><span>,</span></span>
<span><span>  integrations: [</span></span>
<span><span>    sitemap</span><span>(),</span></span>
<span><span>    robotsTxt</span><span>(),</span></span>
<span><span>  ],</span></span>
<span><span>});</span></span>
```

### Special Considerations for Baidu SEO

Speaking of which, I need to talk about Baidu. Baidu has a special requirement: **it doesn’t support sitemap-index.xml**. If you write sitemap-index.xml in robots.txt, Baidu will show “Blocked by Robots,” preventing crawling.

If your site needs Baidu SEO, there are two approaches:

1.  Write only individual sitemap file paths in robots.txt (like sitemap-0.xml), not sitemap-index.xml
2.  Configure a simplified sitemap separately for Baidu, manually submitting through Baidu Webmaster Tools

My personal approach focuses on Google, and for Baidu I manually submit sitemap through Webmaster Tools. After all, for most tech blogs, Google traffic represents a larger share.

### Submit to Google Search Console

After configuring sitemap and robots.txt, don’t forget to submit your sitemap to [Google Search Console](https://search.google.com/search-console). The steps are simple:

1.  Add your site and verify ownership
2.  Find “Sitemaps” in the left menu
3.  Enter `sitemap-index.xml` and submit

After submission, Google usually starts crawling within 1-3 days. You can see crawling progress and discovered issues in Search Console. The first time I saw “Discovered” change to “Indexed,” that sense of accomplishment was truly wonderful.

## Advanced Optimization - Structured Data (JSON-LD)

Honestly, structured data sounds sophisticated, but configuration is genuinely straightforward. And the effects are particularly noticeable.

### What Is Structured Data? Why Configure It?

Have you noticed that some search results are particularly rich? For example, displaying article ratings, publication time, author avatars, even recipe cooking time and calories. These are “Rich Snippets,” powered by structured data.

Simply put, structured data uses a format Google understands to tell it “this is a blog post,” “who the author is,” “when it was published.” Like labeling your website.

Google recommends using JSON-LD format, which is JSON-based and intuitive to write. After configuration, search result click-through rates can improve significantly. For my own blog after configuration, CTR increased by about 15%.

### Implementing JSON-LD in Astro

Configuring JSON-LD in Astro is super simple using the `set:html` directive. Create a component, like `src/components/StructuredData.astro`:

```
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>interface</span><span> Props</span><span> {</span></span>
<span><span>  type</span><span>:</span><span> 'WebSite'</span><span> |</span><span> 'BlogPosting'</span><span> |</span><span> 'Article'</span><span>;</span></span>
<span><span>  title</span><span>:</span><span> string</span><span>;</span></span>
<span><span>  description</span><span>:</span><span> string</span><span>;</span></span>
<span><span>  author</span><span>?:</span><span> string</span><span>;</span></span>
<span><span>  datePublished</span><span>?:</span><span> string</span><span>;</span></span>
<span><span>  image</span><span>?:</span><span> string</span><span>;</span></span>
<span><span>}</span></span>
<span></span>
<span><span>const</span><span> {</span></span>
<span><span>  type</span><span> =</span><span> 'Article'</span><span>,</span></span>
<span><span>  title</span><span>,</span></span>
<span><span>  description</span><span>,</span></span>
<span><span>  author</span><span> =</span><span> 'Your Name'</span><span>,</span></span>
<span><span>  datePublished</span><span>,</span></span>
<span><span>  image</span></span>
<span><span>} </span><span>=</span><span> Astro.props;</span></span>
<span></span>
<span><span>const</span><span> canonicalURL</span><span> =</span><span> new</span><span> URL</span><span>(Astro.url.pathname, Astro.site);</span></span>
<span></span>
<span><span>const</span><span> structuredData</span><span> =</span><span> {</span></span>
<span><span>  "@context"</span><span>: </span><span>"https://schema.org"</span><span>,</span></span>
<span><span>  "@type"</span><span>: type,</span></span>
<span><span>  "headline"</span><span>: title,</span></span>
<span><span>  "description"</span><span>: description,</span></span>
<span><span>  "author"</span><span>: {</span></span>
<span><span>    "@type"</span><span>: </span><span>"Person"</span><span>,</span></span>
<span><span>    "name"</span><span>: author</span></span>
<span><span>  },</span></span>
<span><span>  "datePublished"</span><span>: datePublished,</span></span>
<span><span>  "image"</span><span>: image </span><span>?</span><span> new</span><span> URL</span><span>(image, Astro.site).href </span><span>:</span><span> undefined</span><span>,</span></span>
<span><span>  "url"</span><span>: canonicalURL.href,</span></span>
<span><span>  "mainEntityOfPage"</span><span>: {</span></span>
<span><span>    "@type"</span><span>: </span><span>"WebPage"</span><span>,</span></span>
<span><span>    "@id"</span><span>: canonicalURL.href</span></span>
<span><span>  }</span></span>
<span><span>};</span></span>
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>&lt;</span><span>script</span><span> type</span><span>=</span><span>"application/ld+json"</span><span> set:html</span><span>={</span><span>JSON</span><span>.</span><span>stringify</span><span>(structuredData)} /&gt;</span></span>
```

Then reference it in your article pages:

```
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>import</span><span> StructuredData </span><span>from</span><span> '../components/StructuredData.astro'</span><span>;</span></span>
<span></span>
<span><span>const</span><span> frontmatter</span><span> =</span><span> {</span></span>
<span><span>  title: </span><span>"Complete Guide to Astro Website SEO"</span><span>,</span></span>
<span><span>  description: </span><span>"Step-by-step guide to configuring Astro SEO"</span><span>,</span></span>
<span><span>  author: </span><span>"John Doe"</span><span>,</span></span>
<span><span>  pubDate: </span><span>"2025-12-02"</span><span>,</span></span>
<span><span>  coverImage: </span><span>"/cover.jpg"</span></span>
<span><span>};</span></span>
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>&lt;</span><span>html</span><span>&gt;</span></span>
<span><span>  &lt;</span><span>head</span><span>&gt;</span></span>
<span><span>    &lt;</span><span>StructuredData</span></span>
<span><span>      type</span><span>=</span><span>"BlogPosting"</span></span>
<span><span>      title</span><span>={frontmatter.title}</span></span>
<span><span>      description</span><span>={frontmatter.description}</span></span>
<span><span>      author</span><span>={frontmatter.author}</span></span>
<span><span>      datePublished</span><span>={frontmatter.pubDate}</span></span>
<span><span>      image</span><span>={frontmatter.coverImage}</span></span>
<span><span>    /&gt;</span></span>
<span><span>  &lt;/</span><span>head</span><span>&gt;</span></span>
<span><span>  &lt;</span><span>body</span><span>&gt;</span></span>
<span><span>    &lt;!-- Article content --&gt;</span></span>
<span><span>  &lt;/</span><span>body</span><span>&gt;</span></span>
<span><span>&lt;/</span><span>html</span><span>&gt;</span></span>
```

**Note**: You must use the `set:html` directive, otherwise Astro will escape the JSON into text and it won’t work.

### Common Schema Types

Depending on site type, you can choose different Schemas:

**WebSite**: Suitable for homepage, tells Google this is a website

```
<span><span>{</span></span>
<span><span>  "@context"</span><span>: </span><span>"https://schema.org"</span><span>,</span></span>
<span><span>  "@type"</span><span>: </span><span>"WebSite"</span><span>,</span></span>
<span><span>  "name"</span><span>: </span><span>"Your Site Name"</span><span>,</span></span>
<span><span>  "url"</span><span>: </span><span>"https://yoursite.com"</span><span>,</span></span>
<span><span>  "description"</span><span>: </span><span>"Site description"</span></span>
<span><span>}</span></span>
```

**BlogPosting**: Suitable for blog articles

```
<span><span>{</span></span>
<span><span>  "@context"</span><span>: </span><span>"https://schema.org"</span><span>,</span></span>
<span><span>  "@type"</span><span>: </span><span>"BlogPosting"</span><span>,</span></span>
<span><span>  "headline"</span><span>: </span><span>"Article Title"</span><span>,</span></span>
<span><span>  "author"</span><span>: {</span></span>
<span><span>    "@type"</span><span>: </span><span>"Person"</span><span>,</span></span>
<span><span>    "name"</span><span>: </span><span>"Author Name"</span></span>
<span><span>  },</span></span>
<span><span>  "datePublished"</span><span>: </span><span>"2025-12-02"</span><span>,</span></span>
<span><span>  "image"</span><span>: </span><span>"Cover Image URL"</span></span>
<span><span>}</span></span>
```

**Article**: Suitable for news articles, similar to BlogPosting but Google’s requirements are stricter.

If you want TypeScript type checking, use the `astro-seo-schema` package:

```
<span><span>npm</span><span> install</span><span> schema-dts</span><span> astro-seo-schema</span></span>
```

This package provides complete TypeScript definitions with autocomplete while writing, making errors less likely.

### Validation and Testing

After configuring structured data, definitely validate it’s correct. Two tools:

1.  **[Schema.org Validator](https://validator.schema.org/)**: Paste your webpage URL and it checks if JSON-LD meets standards
    
2.  **[Google Rich Results Test](https://search.google.com/test/rich-results)**: This is more important—it tells you if Google can correctly recognize your structured data
    

I recommend using both, because sometimes one passes while the other warns. Passing both means truly successful configuration.

Common errors:

-   Missing required fields (like `datePublished`)
-   Incomplete image URLs (must use absolute paths, not relative)
-   JSON format errors (extra commas or missing quotes)

When I first saw my site displaying article ratings and publication time in Google search results, that sense of accomplishment was truly wonderful. Though configuration is somewhat tedious, seeing the results makes all the effort worthwhile.

## Performance Optimization Is Also SEO Optimization

Many people don’t realize that site performance is actually an important part of SEO. Google explicitly states that page loading speed affects search rankings. Data shows 55% of users leave slow-loading sites within 3 seconds.

### Core Web Vitals: Google’s Three Performance Metrics

Google uses three metrics to measure site performance, collectively called “Core Web Vitals”:

**LCP (Largest Contentful Paint)**: Time for main page content to finish loading. Standard is under 2.5 seconds. Over 4 seconds is poor.

**FID (First Input Delay)**: Time from user’s first click on a page element to browser response. Standard is under 100 milliseconds.

**CLS (Cumulative Layout Shift)**: Whether page elements suddenly jump around. Like you’re about to click a button, then an image loads and pushes the button down. Standard is under 0.1.

These three metrics directly affect Google rankings. Good news is, Astro’s performance is naturally good—with slight attention, it easily meets standards.

### Astro Performance Optimization Tips

**Image Optimization**

Images are often the main culprit slowing sites down. Astro has an `@astrojs/image` integration (now built into Astro core) that automatically optimizes images:

```
<span><span># Old version required installation, new version built-in</span></span>
<span><span># npm install @astrojs/image</span></span>
```

Use Astro’s `<Image>` component:

```
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>import</span><span> { Image } </span><span>from</span><span> 'astro:assets'</span><span>;</span></span>
<span><span>import</span><span> myImage </span><span>from</span><span> '../assets/my-image.jpg'</span><span>;</span></span>
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>&lt;</span><span>Image</span></span>
<span><span>  src</span><span>={myImage}</span></span>
<span><span>  alt</span><span>=</span><span>"Image description"</span></span>
<span><span>  width</span><span>={</span><span>800</span><span>}</span></span>
<span><span>  height</span><span>={</span><span>600</span><span>}</span></span>
<span><span>  loading</span><span>=</span><span>"lazy"</span></span>
<span><span>/&gt;</span></span>
```

This component automatically:

-   Generates multiple image versions based on device size
-   Converts to WebP format (smaller)
-   Lazy loads (loads only when scrolling to image position)

In a previous project, the homepage had 10 large images. Before optimization, LCP was 4.2 seconds. After switching to the `<Image>` component, it dropped directly to 1.8 seconds.

**Font Optimization**

Custom fonts are also performance killers. The simplest optimization method is adding `font-display: swap`:

```
<span><span>@font-face</span><span> {</span></span>
<span><span>  font-family</span><span>: </span><span>'MyFont'</span><span>;</span></span>
<span><span>  src</span><span>: </span><span>url</span><span>(</span><span>'/fonts/my-font.woff2'</span><span>) </span><span>format</span><span>(</span><span>'woff2'</span><span>);</span></span>
<span><span>  font-display</span><span>: </span><span>swap</span><span>; </span><span>/* Key */</span></span>
<span><span>}</span></span>
```

`font-display: swap` means: during font loading, first display text with system font, then switch after loading. This way users don’t see a blank page.

A better solution is using Google Fonts’ optimized version:

```
<span><span>&lt;</span><span>link</span><span> rel</span><span>=</span><span>"preconnect"</span><span> href</span><span>=</span><span>"https://fonts.googleapis.com"</span><span>&gt;</span></span>
<span><span>&lt;</span><span>link</span><span> rel</span><span>=</span><span>"preconnect"</span><span> href</span><span>=</span><span>"https://fonts.gstatic.com"</span><span> crossorigin</span><span>&gt;</span></span>
<span><span>&lt;</span><span>link</span><span> href</span><span>=</span><span>"https://fonts.googleapis.com/css2?family=Inter:wght@400;700&amp;display=swap"</span><span> rel</span><span>=</span><span>"stylesheet"</span><span>&gt;</span></span>
```

Notice `&display=swap` at the end of the URL—that’s font optimization.

**Code Splitting and Lazy Loading**

Astro’s Islands Architecture itself is the best code splitting solution. But if you use React, Vue, or other framework components, remember to add lazy loading directives:

```
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>import</span><span> MyHeavyComponent </span><span>from</span><span> '../components/MyHeavyComponent.jsx'</span><span>;</span></span>
<span></span>
<span><span>---</span></span>
<span></span>
<span><span>&lt;!-- Load only when component enters viewport --&gt;</span></span>
<span><span>&lt;</span><span>MyHeavyComponent</span><span> client:visible</span><span> /&gt;</span></span>
```

The `client:visible` directive waits until the component scrolls into the visible area before loading JS, greatly improving first-screen speed.

### Monitor Performance with Lighthouse

After optimization, how do you know the results? Run Lighthouse scoring.

In Chrome browser, press F12 to open developer tools, find the “Lighthouse” tab, and click “Analyze page load.” It scores your site (out of 100) and lists all performance issues.

My habit is running Lighthouse before each new release, ensuring scores are above 90. Below 90 requires investigating causes and targeted optimization.

There’s also an online tool [PageSpeed Insights](https://pagespeed.web.dev/)—enter a URL to test, and you can even see real user performance data. Quite convenient.

Astro’s advantage is here: zero JavaScript by default, solid performance foundation. After rebuilding my blog with Astro, Lighthouse score jumped from 78 directly to 98. This improvement is immediate.

## Practical Checklist and Common Issues

After covering all this configuration, I’ve compiled a checklist you can follow item by item.

### SEO Configuration Checklist (15 Core Checks)

**Basic Configuration**

-   Configured `site` field in `astro.config.mjs`
-   Created `BaseHead.astro` component to centrally manage meta tags
-   Each page has unique title (50-60 characters)
-   Each page has description (120-160 characters)
-   Configured Open Graph tags (title, description, image, url)
-   Configured Twitter Card tags

**Sitemap and Robots**

-   Installed and configured `@astrojs/sitemap`
-   Added sitemap link in `<head>`
-   Created `robots.txt` file
-   Submitted sitemap through Google Search Console

**Structured Data**

-   Homepage configured with WebSite type JSON-LD
-   Article pages configured with BlogPosting/Article type JSON-LD
-   Passed Schema.org validator
-   Passed Google Rich Results Test

**Performance Optimization**

-   Lighthouse score above 90
-   Core Web Vitals three metrics meet standards (LCP<2.5s, FID<100ms, CLS<0.1)

Print this checklist and check item by item. After checking everything, your Astro site SEO is basically configured.

### Common Issue Troubleshooting

**Q1: Site not indexed by Google?**

Possible causes and solutions:

1.  **robots.txt blocking crawling**: Check if robots.txt has `Disallow: /`, remove if present
2.  **Sitemap not submitted**: Submit sitemap through Google Search Console
3.  **Site too new**: New sites need 1-2 weeks to be indexed, be patient
4.  **Content quality too poor**: Google doesn’t index low-quality content, ensure articles have actual value

**Q2: Sitemap still shows errors after submission?**

Check these points:

-   Is the `site` field in `astro.config.mjs` correct?
-   Can the sitemap URL path be accessed normally? (Try entering `yoursite.com/sitemap-index.xml` in browser)
-   Are any pages returning 404 errors?
-   For Baidu, check if you used sitemap-index (Baidu doesn’t support it)

**Q3: How to do Baidu SEO?**

Baidu SEO differs from Google in some ways:

1.  Don’t write `sitemap-index.xml` in robots.txt, write individual sitemap file paths
2.  Manually submit sitemap through [Baidu Webmaster Tools](https://ziyuan.baidu.com/)
3.  Baidu has stricter new site review, indexing time usually longer than Google
4.  Baidu places more emphasis on Chinese content quality and originality

**Q4: SEO configuration for multilingual sites?**

If your site supports multiple languages, you need to additionally configure `hreflang` tags:

```
<span><span>&lt;</span><span>link</span><span> rel</span><span>=</span><span>"alternate"</span><span> hreflang</span><span>=</span><span>"zh-CN"</span><span> href</span><span>=</span><span>"https://yoursite.com/zh/article"</span><span> /&gt;</span></span>
<span><span>&lt;</span><span>link</span><span> rel</span><span>=</span><span>"alternate"</span><span> hreflang</span><span>=</span><span>"en-US"</span><span> href</span><span>=</span><span>"https://yoursite.com/en/article"</span><span> /&gt;</span></span>
<span><span>&lt;</span><span>link</span><span> rel</span><span>=</span><span>"alternate"</span><span> hreflang</span><span>=</span><span>"x-default"</span><span> href</span><span>=</span><span>"https://yoursite.com/en/article"</span><span> /&gt;</span></span>
```

`x-default` specifies the default language version. This way Google correctly identifies relationships between language versions.

### Continuous Optimization Recommendations

SEO isn’t a one-time configuration—it requires continuous optimization:

**Regularly Update Content**: According to research, sites with regular updates typically rank about 30% higher than static sites. Publish at least 1-2 articles weekly.

**Monitor Google Search Console Data**:

-   See which keywords bring traffic
-   Discover which pages have low CTR and optimize their title and description
-   Check crawl errors and fix promptly

**Analyze User Search Keywords**:

-   See what terms users search to find your site
-   Create new content based on these terms
-   Optimize existing articles, adding relevant keywords

**Optimize Low CTR Pages**:

-   If a page has many impressions but low CTR, the title or description isn’t attractive enough
-   Rewrite more attractive descriptions
-   Add numbers, questions, or emotional words to titles

I spend 1 hour weekly reviewing Search Console data, finding optimization opportunities. Maintaining this habit leads to noticeable ranking improvements.

## Conclusion

After all this, here’s the summary: Astro is naturally suited for SEO and configuration isn’t complicated.

It’s really just three things:

1.  **Basic meta tags**: title, description, OG tags, centrally managed with BaseHead component
2.  **Sitemap and robots.txt**: Use official plugin, one command done, don’t forget to submit to Google Search Console
3.  **Structured data**: Configure JSON-LD, aim for rich results

Don’t neglect performance optimization—Lighthouse score of 90+ is the baseline requirement. Lazy load images, add `font-display: swap` to fonts—these small details all boost rankings.

Configuring SEO is indeed somewhat tedious, but seeing rankings improve makes all the effort worthwhile. Following this article’s steps, you can complete core configuration in 30 minutes. Within a week or two, you’ll see your site being indexed in Google Search Console.

Now, immediately open your Astro project and configure item by item following the checklist above. After configuration, remember to submit your sitemap, then wait patiently. Come back in a week to check indexing status—you’ll be pleasantly surprised to find rankings have improved.

Good luck!

## FAQ

How long does it take to set up SEO for an Astro website?

Complete core SEO setup takes about 30 minutes:  
• Meta tags  
• Sitemap  
• robots.txt  
• JSON-LD structured data

Within 1-2 weeks, you'll see your site being indexed in Google Search Console.

Why is Astro better for SEO than Next.js?

Astro:  
• Outputs zero JavaScript by default  
• Generates pure HTML that search engines can crawl immediately

Next.js:  
• Includes React runtime even for static sites  
• Makes JavaScript bundle 90% larger  
• Requires JS execution for content

Do I need to manually create sitemap and robots.txt?

No, use Astro's official plugins:  
• @astrojs/sitemap  
• @astrojs/robots

These automatically generate sitemap and robots.txt based on your pages. Just install and configure in astro.config.mjs.

What meta tags are essential for SEO?

Essential meta tags:  
• title  
• description  
• Open Graph tags (og:title, og:description, og:image)  
• Twitter Card tags  
• canonical URL

Create a BaseHead component to manage these centrally.

How do I submit my sitemap to Google?

1) Generate sitemap using @astrojs/sitemap plugin  
2) Submit sitemap URL to Google Search Console  
3) Verify ownership of your site  
4) Monitor indexing status in Search Console dashboard

What is JSON-LD structured data and why is it important?

JSON-LD is structured data that helps search engines understand your content better.

Benefits:  
• Enables rich results (like star ratings, breadcrumbs) in search results  
• Improves click-through rates and visibility

How much can SEO optimization improve search rankings?

Proper SEO configuration can significantly improve rankings.

Real-world results:  
• Lighthouse score improvement from 78 to 98  
• Sites with regular content updates typically rank 30% higher than static sites

15 min read · Published on: Dec 2, 2025 · Modified on: Jan 15, 2026