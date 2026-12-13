const withPWA = require("next-pwa");
const { withSentryConfig } = require("@sentry/nextjs/config");

const nextConfig = {};

const configWithPwa = withPWA({
  dest: "public",
  // Next.js does not serve this file; precaching it would fail the installation
  buildExcludes: [/dynamic-css-manifest\.json$/],
})(nextConfig);

const SentryWebpackPluginOptions = {
  // Additional config options for the Sentry Webpack plugin. Keep in mind that
  // the following options are set automatically, and overriding them is not
  // recommended:
  //   release, url, org, project, authToken, configFile, stripPrefix,
  //   urlPrefix, include, ignore

  silent: true, // Suppresses all logs
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = withSentryConfig(configWithPwa, SentryWebpackPluginOptions);
