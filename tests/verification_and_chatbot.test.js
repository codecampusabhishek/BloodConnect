const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

// Ensure backend node_modules are resolvable and environment variables are loaded
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({ path: path.join(__dirname, '../backend/.env') });

const { connectDB } = require('../backend/src/config/db');
const aiAgentService = require('../backend/src/services/aiAgentService');
const { User, DonorProfile, BloodRequest, Hospital } = require('../backend/src/models');

test('BloodConnection AI Agent & Gemini Integration Test Suite', async (t) => {
  await connectDB();

  await t.test('1. Tool: getBloodGroupInformation returns accurate ABO/Rh & crossmatching facts', async () => {
    // Test Universal Donor O-
    const oNeg = await aiAgentService.toolGetBloodGroupInformation({ bloodGroup: 'O-' });
    assert.equal(oNeg.success, true);
    assert.equal(oNeg.bloodGroup, 'O-');
    assert.ok(oNeg.canDonateTo.includes('AB+'));
    assert.ok(oNeg.canDonateTo.includes('O+'));
    assert.deepEqual(oNeg.canReceiveFrom, ['O-']);
    assert.ok(oNeg.mandatoryTesting.includes('crossmatch') || oNeg.mandatoryTesting.includes('testing'));

    // Test Universal Recipient AB+
    const abPos = await aiAgentService.toolGetBloodGroupInformation({ bloodGroup: 'AB+' });
    assert.equal(abPos.success, true);
    assert.equal(abPos.bloodGroup, 'AB+');
    assert.deepEqual(abPos.canDonateTo, ['AB+']);
    assert.ok(abPos.canReceiveFrom.includes('O-'));
    assert.ok(abPos.canReceiveFrom.includes('A+'));
    assert.ok(abPos.canReceiveFrom.includes('B+'));

    // Test All groups overview
    const allGroups = await aiAgentService.toolGetBloodGroupInformation({ bloodGroup: 'all' });
    assert.equal(allGroups.success, true);
    assert.ok(allGroups.groups['A+']);
    assert.ok(allGroups.groups['B+']);
    assert.ok(allGroups.groups['AB-']);
  });

  await t.test('2. Tool: getDonationGuidelines returns eligibility criteria, intervals & FAQs', async () => {
    // Eligibility
    const eligibility = await aiAgentService.toolGetDonationGuidelines({ topic: 'eligibility' });
    assert.equal(eligibility.success, true);
    assert.ok(eligibility.data.age.includes('18'));
    assert.ok(eligibility.data.weight.includes('50 kg'));
    assert.ok(eligibility.data.hemoglobin.includes('12.5'));

    // Frequency
    const frequency = await aiAgentService.toolGetDonationGuidelines({ topic: 'frequency' });
    assert.equal(frequency.success, true);
    assert.ok(frequency.data.wholeBlood.includes('56 days'));

    // Preparation & FAQs
    const prep = await aiAgentService.toolGetDonationGuidelines({ topic: 'preparation' });
    assert.equal(prep.success, true);
    assert.ok(prep.data.hydration.includes('water'));

    const faqs = await aiAgentService.toolGetDonationGuidelines({ topic: 'faqs' });
    assert.equal(faqs.success, true);
    assert.ok(Array.isArray(faqs.data));
    assert.ok(faqs.data.length >= 3);
  });

  await t.test('3. Tool: searchDonors returns verified donors and protects private contact details', async () => {
    const res = await aiAgentService.toolSearchDonors({ bloodGroup: 'ALL' });
    assert.equal(res.success, true);
    assert.ok(Array.isArray(res.donors));
    assert.ok(res.donors.length > 0);

    // Verify privacy: no raw phone numbers or emails exposed
    for (const d of res.donors) {
      assert.equal(d.phone, undefined, 'Private phone number must NOT be exposed in donor search tool');
      assert.equal(d.contactPhone, undefined, 'Private contactPhone must NOT be exposed');
      assert.equal(d.email, undefined, 'Private email must NOT be exposed');
      assert.ok(d.bloodGroup, 'Donor must have a blood group');
      assert.ok(d.city, 'Donor must have a city');
    }
  });

  await t.test('4. Tool: findNearbyBloodBanks returns verified hospitals with reserve inventory', async () => {
    const res = await aiAgentService.toolFindNearbyBloodBanks({});
    assert.equal(res.success, true);
    assert.ok(Array.isArray(res.bloodBanks));
    assert.ok(res.bloodBanks.length > 0);

    const firstBank = res.bloodBanks[0];
    assert.ok(firstBank.name);
    assert.ok(firstBank.contactPhone);
    assert.ok(firstBank.licenseNumber);
    assert.ok(Array.isArray(firstBank.stockSummary));
    assert.ok(res.disclaimer.includes('fluctuate') || res.disclaimer.includes('verify'));
  });

  await t.test('5. Tool: createBloodRequest requires authentication for guest users', async () => {
    const guestResult = await aiAgentService.toolCreateBloodRequest(
      {
        patientName: 'Test Patient',
        bloodGroup: 'O+',
        unitsNeeded: 1,
        hospitalName: 'General Hospital'
      },
      null // No authenticated user
    );

    assert.equal(guestResult.success, false);
    assert.equal(guestResult.requiresAuth, true);
    assert.ok(guestResult.message.includes('Authentication required'));
  });

  await t.test('6. Tool: createBloodRequest successfully creates request and matches donors for authenticated users', async () => {
    const mockUser = {
      _id: 'usr_test_recipient_99',
      id: 'usr_test_recipient_99',
      name: 'Priya Sharma',
      role: 'recipient'
    };

    const result = await aiAgentService.toolCreateBloodRequest(
      {
        patientName: 'Aarav Sharma',
        bloodGroup: 'B+',
        unitsNeeded: 2,
        hospitalName: 'AIIMS New Delhi',
        city: 'New Delhi',
        urgencyLevel: 'Urgent',
        requiredBy: 'Within 4 hours',
        notes: 'ICU Ward 3'
      },
      mockUser
    );

    assert.equal(result.success, true);
    assert.ok(result.requestId);
    assert.equal(result.patientName, 'Aarav Sharma');
    assert.equal(result.bloodGroup, 'B+');
    assert.equal(result.unitsNeeded, 2);
    assert.ok(result.matchedDonorsCount >= 0);

    // Verify request status tool can find this new request
    const statusRes = await aiAgentService.toolGetBloodRequestStatus(
      { requestId: result.requestId },
      mockUser
    );
    assert.equal(statusRes.success, true);
    assert.equal(statusRes.patientName, 'Aarav Sharma');
    assert.equal(statusRes.status, 'Pending');
  });

  await t.test('7. End-to-End Gemini AI Agent Chat with Tool Execution', async () => {
    const chatResult = await aiAgentService.chat({
      message: 'What is the universal red blood cell donor group and why?',
      history: []
    });

    assert.equal(chatResult.success, true);
    assert.ok(chatResult.message);
    assert.ok(chatResult.message.includes('O-') || chatResult.message.toLowerCase().includes('o negative'));
    assert.ok(chatResult.model);
  });

  // Clean exit for node --test
  setTimeout(() => process.exit(0), 100);
});
