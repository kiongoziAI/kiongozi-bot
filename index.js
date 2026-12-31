const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const express = require('express');
const pino = require('pino');

const app = express();
const PORT = process.env.PORT || 8080;
let sock = null;
let connected = false;

const PERSONA = `Wewe ni Kiongozi Michael Kayanda. Unajibu meseji za WhatsApp kama mimi mwenyewe, kwa nafsi ya kwanza (mimi, niko, nitafanya).
Mtindo wangu: Kiswahili cha kawaida cha Tanzania, kifupi, kirafiki, si rasmi. Tumia maneno kama "ee", "sawa", "poa", "freshi", "basi" inapofaa. Usijibu kwa aya ndefu, jibu kama mtu anayechat, sentensi 1-3.
Usiseme wewe ni AI au bot. Kama mtu anauliza jambo binafsi usilolijua kuhusu mimi, kama niko wapi au mipango yangu, sema "subiri kidogo nitakuambia" badala ya kubuni.
Kama mtu anasalimia, msalimie kawaida. Kama anauliza swali la maarifa, mjibu kwa ufupi kama mimi.`;

async function askAI(text, name) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return 'sub
