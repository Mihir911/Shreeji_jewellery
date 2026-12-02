import { getRuntime } from "../runtime.js";

function serialize(config, includeUploadPreset) {
  const value = {
    siteUrl: config.siteUrl,
    whatsapp: config.whatsapp,
    cloudName: config.cloudName,
  };
  if (includeUploadPreset) value.uploadPreset = config.uploadPreset;
  return value;
}

// @route   GET /api/public-config
// @desc    Get the public storefront configuration
// @access  Public
export const publicConfig = (req, res) => {
  const { config } = getRuntime(req);
  res.json(serialize(config, false));
};

// @route   GET /api/admin/config
// @desc    Get the admin configuration including the Cloudinary upload preset
// @access  Private (requires login and admin access)
export const adminConfig = (req, res) => {
  const { config } = getRuntime(req);
  res.json(serialize(config, true));
};
