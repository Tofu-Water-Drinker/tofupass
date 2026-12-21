const fs = require("node:fs");

module.exports = function (eleventyConfig) {
  const hasWords = () => fs.existsSync("assets/js/wordlists.js");
  eleventyConfig.on("eleventy.before", () => {
    if (process.env.ELEVENTY_RUN_MODE !== "build" || hasWords()) return;
    const message = "Missing assets/js/wordlists.js. The English generators will not work. Do not deploy this build.";
    if (process.env.NODE_ENV === "production") throw new Error(message);
    console.warn(message);
  });

  // A local preview may use the public stub. Production always requests the real list.
  eleventyConfig.addGlobalData("useSampleWords", () =>
    process.env.ELEVENTY_RUN_MODE === "serve" && !hasWords()
  );
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("cheater");
  eleventyConfig.addPassthroughCopy("tofu.png");
  eleventyConfig.addPassthroughCopy("alert.png");
  eleventyConfig.addPassthroughCopy("excited.png");
  eleventyConfig.addPassthroughCopy("MisoUN.png");
  eleventyConfig.addPassthroughCopy("tofu.webp");
  eleventyConfig.addPassthroughCopy("alert.webp");
  eleventyConfig.addPassthroughCopy("excited.webp");
  eleventyConfig.addPassthroughCopy("MisoUN.webp");
  eleventyConfig.addPassthroughCopy("favicon.ico");
  eleventyConfig.addPassthroughCopy("robots.txt");
  eleventyConfig.addPassthroughCopy("sitemap.xml");

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
};
