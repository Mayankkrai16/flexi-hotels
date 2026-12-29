// Expedia Rapid API – slot reserved. Requires Expedia Partner Solutions approval and passing Rapid launch requirements.
exports.id = "expedia"; exports.name = "Expedia";
exports.requires = "Expedia Partner Solutions approval + Rapid launch requirements (Expedia logos need written approval); then EXPEDIA_API_KEY and EXPEDIA_SECRET. https://developers.expediagroup.com/rapid";
exports.configured = () => false;
exports.search = async () => { throw new Error("not_implemented"); };
