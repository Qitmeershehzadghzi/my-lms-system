const QRCode = require("qrcode");
const crypto = require("crypto");

const generateUniqueQrString = () => crypto.randomBytes(16).toString("hex");

const generateQrImage = async (qrString) => {
  return QRCode.toDataURL(qrString, { errorCorrectionLevel: "M", margin: 2, width: 300 });
};

module.exports = { generateUniqueQrString, generateQrImage };
