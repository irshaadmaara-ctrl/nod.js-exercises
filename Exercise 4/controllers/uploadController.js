const { v2: cloudinary } = require('cloudinary');
const User = require('../models/User');
const { toPublicUser } = require('../utils/publicUser');

exports.profilePicture = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ error: 'A profile picture file is required.' });
  }

  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return res.status(503).json({ error: 'Profile picture uploads are not configured.' });
  }

  try {
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET
    });
    const uploaded = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({
        folder: 'finance-profile-pictures',
        resource_type: 'image'
      }, (error, result) => error ? reject(error) : resolve(result));
      stream.end(req.file.buffer);
    });

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { profilePicture: uploaded.secure_url },
      { new: true, runValidators: true }
    );
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.json({ user: toPublicUser(user) });
  } catch (error) {
    return next(error);
  }
};
