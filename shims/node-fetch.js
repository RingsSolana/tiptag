const fetch = (...args) => globalThis.fetch(...args)

module.exports = fetch
module.exports.default = fetch
