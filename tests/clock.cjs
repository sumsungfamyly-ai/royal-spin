// Only preloaded in the integration-test child process. Real I/O, faster game timers.
const origin = Date.now(), now = Date.now.bind(Date); Date.now = () => origin + (now() - origin) * 4;
