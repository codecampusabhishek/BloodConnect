const express = require('express');
const router = express.Router ? express.Router() : {};
const newsletterController = require('../controllers/newsletterController');

router.post ? router.post('/subscribe', newsletterController.subscribe) : null;

module.exports = router;
