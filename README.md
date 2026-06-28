# FE-Optimized WYSIWYG Extension for Directus

A custom WYSIWYG (TinyMCE) editor interface wrapper for Directus that allows administrators and content editors to define **custom, SEO-friendly URL paths** for media assets (images, videos, audio) inserted into the editor.

By default, Directus stores and renders media as `/assets/<file-uuid>`. This extension empowers Front-End developers to configure custom URL routing patterns (e.g., `/media/products/sunset-beach.jpg`) directly inside the rich text content while maintaining active editing previews inside the CMS editor iframe.

---

## Features

1. **Custom URL Paths (SEO Optimized)**: Direct editing input for `URL Path (Src / Href)` on media selection/edit, allowing custom SEO filenames.
2. **Auto-formatting with Patterns**: Define a global `Media URL Format Pattern` using placeholders like `{{id}}`, `{{title}}`, and `{{filename}}` (e.g., `/static/{{id}}-{{filename}}`).
3. **Editor Iframe Normalization**: Seamlessly swaps custom URLs to valid `/assets/<file-uuid>` endpoints inside the TinyMCE editor iframe during editing to keep media previewing successfully, then automatically restores the custom URLs upon saving to the database.
4. **Original Extension Compatibility**: Retains all default configuration options of the core Directus WYSIWYG editor (Toolbar items, Upload Folder, Token settings, etc.).

---

## Installation

Run the following command inside your Directus project directory:

```bash
npm install directus-extension-fe-optimized-wysiwyg
```

Alternatively, copy the built folder into your Directus `extensions/interfaces/` directory.

---

## Configuration

When configuring a text/HTML field in Directus:
1. Go to **Settings -> Data Model -> [Your Collection] -> [Your Field]**.
2. Set the interface to **FE-Optimized WYSIWYG**.
3. Under the Interface settings, configure:
   * **Media URL Format Pattern**: Specify the naming convention using variables (e.g., `/media/{{id}}-{{filename}}`).
   * Available variables:
     * `{{id}}`: File UUID.
     * `{{title}}`: File title in Directus.
     * `{{filename}}` / `{{filename_download}}`: Original uploaded filename.

---

## How It Works

* **HTML Storage**: Inserts the custom/formatted URL into the `src`/`href` attribute of HTML tags, adding a reference attribute `data-directus-src="/assets/<file-uuid>"` to preserve the relationship.
  ```html
  <img src="/media/products/laptop.jpg" data-directus-src="/assets/c86ce499-aecf-4073-829d-ae908aa0e148" alt="Laptop" />
  ```
* **CMS Editing Hook**: On editor load, swaps the custom `src` with `/assets/<uuid>` temporarily so the browser inside the admin interface can render the image. On saving, swaps it back to the custom SEO path.
