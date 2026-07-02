const { uploadProductImage } = require("../middleware/uploadProductImage");

const uploadImage = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file uploaded" });
    }
    const imgKey = req.uploadedImgKey || req.file.filename.replace(/\.[^.]+$/, "");
    const imageUrl = `/products/photos/${req.file.filename}`;
    res.status(201).json({
      message: "Image uploaded",
      imgKey,
      imageUrl,
      filename: req.file.filename
    });
  } catch (error) {
    res.status(500).json({ message: "Upload failed", error: error.message });
  }
};

module.exports = { uploadImage, uploadProductImage };