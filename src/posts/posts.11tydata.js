// Settings shared by every journal post in this folder. This file is not a post.
module.exports = {
  layout: "post.njk",
  tags: "posts",
  eleventyComputed: {
    // Short notes and Instagram posts live on the Journal page only; a post hidden from the
    // website (draft) gets no page at all.
    permalink: (data) => (data.draft || (data.kind && data.kind !== "long") ? false : `/blog/${data.page.fileSlug}/`),
  },
};
