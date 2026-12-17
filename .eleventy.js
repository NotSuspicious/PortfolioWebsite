module.exports = function (eleventyConfig) {
    eleventyConfig.addPassthroughCopy("src/css");
    eleventyConfig.addPassthroughCopy("src/experience/**/media/**");
    eleventyConfig.addPassthroughCopy("src/projects/**/media/**");
    eleventyConfig.addPassthroughCopy("src/about/media/**");

    eleventyConfig.addCollection("experiences", (api) =>
        api
            .getFilteredByGlob("src/experience/*/index.md")
            .sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99)),
    );
    eleventyConfig.addCollection("projects", (api) =>
        api
            .getFilteredByGlob("src/projects/*/index.md")
            .sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99)),
    );

    eleventyConfig.addFilter("monthYear", (value) => {
        if (!value) return "";
        const date = value instanceof Date ? value : new Date(value);
        if (isNaN(date)) return String(value);
        return date.toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
            timeZone: "UTC",
        });
    });

    // Obsidian lets text sit directly under an embed, but in markdown that line becomes part
    // of the embed's raw HTML block, so its *italics*, **bold** and `code` show as literal
    // symbols. A blank line after each standalone embed line keeps the next line markdown.
    eleventyConfig.addPreprocessor("embedSpacing", "md", (data, content) =>
        content.replace(/^([ \t]*<iframe\b.*<\/iframe>[ \t]*)\r?\n(?=[ \t]*\S)/gm, "$1\n\n"),
    );

    // Open every external (http/https) link in a new tab.
    eleventyConfig.addTransform("externalLinks", function (content) {
        if (!(this.page.outputPath || "").endsWith(".html")) return content;
        return content.replace(
            /<a\s+([^>]*?)href="(https?:\/\/[^"]*)"([^>]*)>/gi,
            (match, pre, href, post) => {
                if (/\btarget=/.test(pre + post)) return match;
                return `<a ${pre}href="${href}"${post} target="_blank" rel="noopener noreferrer">`;
            },
        );
    });

    return {
        // Markdown pages use no template tags; skipping Liquid keeps code snippets
        // containing {{ or {% from breaking the build.
        markdownTemplateEngine: false,
        dir: {
            input: "src",
            output: "public",
        },
    };
};
