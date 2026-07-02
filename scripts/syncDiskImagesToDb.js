/**
 * DISABLED — blind disk-to-DB image sync caused wrong/duplicate product images.
 * Use scripts/downloadCuratedImages.js with curatedProductImageUrls.js instead.
 */
console.error("syncDiskImagesToDb.js is PERMANENTLY DISABLED.");
console.error("Use: node scripts/downloadCuratedImages.js");
console.error("Then: node scripts/resetProductImages.js");
process.exit(1);
