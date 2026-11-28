import { sendProblem } from "../http/problem.js";

export function createConfigController(config) {
  function serialize(includeUploadPreset) {
    const value = {
      siteUrl: config.siteUrl,
      whatsapp: config.whatsapp,
      cloudName: config.cloudName,
    };
    if (includeUploadPreset) value.uploadPreset = config.uploadPreset;
    return value;
  }

  return {
    publicConfig(req, res) {
      res.json(serialize(false));
    },
    adminConfig(req, res) {
      res.json(serialize(true));
    },
  };
}
