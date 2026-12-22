/*
Image uploads | Server | SUITAPP Web App
The saved extension comes from this list, never from the uploaded file name,
so the server cannot be made to serve an upload as a web page or a script.
*/


const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const multer = require('multer');

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp'
};
const MAX_BYTES = 5 * 1024 * 1024;


// folder: 'avatars' or 'posts', inside public/images next to the server code (not the working directory)
const imageUpload = (folder) => multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '../public/images', folder),
    filename: (req, file, cb) => {
      cb(null, randomUUID() + EXTENSIONS[file.mimetype]);
    }
  }),
  fileFilter: (req, file, cb) => {
    cb(null, Object.hasOwn(EXTENSIONS, file.mimetype));
  },
  limits: { fileSize: MAX_BYTES, files: 1 }
});

// the password arrives together with the file, so a rejected request has already saved its upload
const removeRejectedUpload = (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode >= 400 && req.file) {
      fs.unlink(req.file.path, () => {});
    }
  });
  next();
};


module.exports = { imageUpload, removeRejectedUpload };
