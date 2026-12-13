const discoverService = require("../services/discover.service");
const ApiResponse = require("../utils/apiResponse");

const getFeed = async (_req, res) => {
  const feed = await discoverService.getHomeFeed();
  return ApiResponse.success(res, feed, "Discover feed retrieved successfully");
};

const getBootstrap = async (req, res) => {
  const bootstrap = await discoverService.getMobileBootstrap(req.user);
  return ApiResponse.success(
    res,
    bootstrap,
    "Mobile bootstrap feed retrieved successfully",
  );
};

module.exports = {
  getFeed,
  getBootstrap,
};
