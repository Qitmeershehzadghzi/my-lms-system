const crypto = require("crypto");
const env = require("../config/env");
const logger = require("../utils/logger");

/**
 * PAYMENT SERVICE — abstract adapter for Pakistan's bill-payment aggregators
 * (1LINK / 1BILL). Business logic is provider-agnostic: the webhook controller
 * calls `verifySignature` + `parsePayment`, so swapping to a different
 * aggregator only touches this file.
 *
 * CONFIG (.env):
 *   ONEBILL_ENABLED=true
 *   ONEBILL_MERCHANT_ID=...
 *   ONEBILL_SECRET_KEY=...        # HMAC-SHA256 webhook signature secret
 *   ONEBILL_BILLER_CODE=0001      # 4-digit biller code (consumer-number prefix)
 *   ONEBILL_DEV_MODE=true         # accept unsigned webhooks in development
 *
 * DEV MODE is an explicit, clearly-marked development fallback: when
 * ONEBILL_SECRET_KEY is empty, signatures are accepted and a warning is
 * logged. Never enable it in production.
 */

const isEnabled = () => Boolean(env.onebillEnabled && env.onebillSecretKey);
const devMode = () => Boolean(env.onebillDevMode && !env.onebillSecretKey);

/**
 * Verifies an HMAC-SHA256 webhook signature (header `x-1bill-signature`).
 * The canonical payload for signing is the RAW request body string.
 *
 * @param {string} rawBody       exact raw request body (string)
 * @param {string} signature     signature from the request header
 * @returns {boolean}
 */
const verifySignature = ({ rawBody, signature, secret }) => {
  const key = secret || env.onebillSecretKey;
  if (!signature) return devMode();
  if (!key) {
    if (devMode()) {
      logger.warn("[1bill] dev mode — accepting unsigned webhook");
      return true;
    }
    return false;
  }

  try {
    const expected = crypto.createHmac("sha256", key).update(String(rawBody || "")).digest("base64");
    const received = String(signature || "").trim();
    const a = Buffer.from(expected);
    const b = Buffer.from(received);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
};

/**
 * Parses a provider payment notification into a normalized shape.
 * Providers may wrap fields differently; keep normalization here so the
 * controller never deals with provider-specific names.
 */
const parsePayment = (payload = {}) => {
  const p = payload || {};
  return {
    consumerNumber: String(p.consumerNumber || p.consumer_no || p.account || ""),
    amount: Number(p.amount || p.amountPaid || p.paidAmount || 0),
    transactionRef: String(p.transactionRef || p.txnRef || p.transactionId || p.referenceNo || ""),
    paymentMode: String(p.paymentMode || p.channel || p.paymentType || ""),
    responseCode: String(p.responseCode || p.response_code || p.status || ""),
    paidAt: p.paymentDate || p.transactionDate || new Date().toISOString(),
    idempotencyKey: String(
      p.idempotencyKey || p.transactionRef || p.txnRef || p.transactionId || p.referenceNo || ""
    ),
    signature: String(p.signature || ""),
    raw: p,
  };
};

/**
 * Generates a deterministic numeric consumer number in a 1LINK-style biller
 * format: <4-digit biller code><numeric account>. Built from the school code
 * and GR number digits so re-generation always produces the same value.
 *
 * NOTE: align `ONEBILL_BILLER_CODE` and the exact field widths with the
 * provider's published specification when integrating a live biller.
 *
 * @returns {string} 13-digit numeric string
 */
const generateConsumerNumber = ({ schoolCode = "", grNumber = "" }) => {
  const biller = String(env.onebillBillerCode || "0001").replace(/\D/g, "").padStart(4, "0").slice(0, 4);
  const source = `${schoolCode}${grNumber}`.replace(/\D/g, "");
  const core = source.padStart(9, "0").slice(-9);
  return `${biller}${core}`;
};

module.exports = {
  isEnabled,
  devMode,
  verifySignature,
  parsePayment,
  generateConsumerNumber,
};
