// ============ MOCK SMS SERVICE (NO COST) ============

const sendSMS = async (toPhoneNumber, message) => {
  try {
    if (!toPhoneNumber || toPhoneNumber.length < 10) {
      console.warn('⚠️ Invalid phone number:', toPhoneNumber);
      return { success: false, message: 'Invalid phone number' };
    }

    // Format phone number
    let formattedPhone = toPhoneNumber;
    if (!formattedPhone.startsWith('+')) {
      if (formattedPhone.startsWith('0')) {
        formattedPhone = '+250' + formattedPhone.substring(1);
      } else if (!formattedPhone.startsWith('+250')) {
        formattedPhone = '+250' + formattedPhone;
      }
    }

    // ===== MOCK SMS (Just log it) =====
    console.log('\n');
    console.log('╔════════════════════════════════════════════╗');
    console.log('║           📱 SMS NOTIFICATION 📱            ║');
    console.log('╠════════════════════════════════════════════╣');
    console.log('║ TO:', formattedPhone.padEnd(37) + '║');
    console.log('╠════════════════════════════════════════════╣');
    console.log('║ MESSAGE:                                    ║');
    
    // Print message line by line
    const lines = message.split('\n');
    lines.forEach(line => {
      const paddedLine = line.substring(0, 40).padEnd(40);
      console.log('║ ' + paddedLine + '║');
    });
    
    console.log('╠════════════════════════════════════════════╣');
    console.log('║ STATUS: ✅ MOCK SMS (Not actually sent)    ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('\n');

    // Return success
    return {
      success: true,
      messageSid: 'MOCK_' + Date.now(),
      message: 'SMS logged (MOCK - not actually sent)'
    };

  } catch (error) {
    console.error('❌ SMS error:', error.message);
    return {
      success: false,
      message: error.message
    };
  }
};

// ============ SMS TEMPLATES ============

const sendReferralCreatedSMS = async (chwName, patientName, facilityName, phoneNumber) => {
  const message = `Hi ${chwName},

You have successfully created a referral for ${patientName} to ${facilityName}.

Referral sent!

- HealthLink`;
  
  return sendSMS(phoneNumber, message);
};

const sendReferralReceivedSMS = async (facilityName, patientName, chwName, phoneNumber) => {
  const message = `Hi ${facilityName} team,

New referral received!

Patient: ${patientName}
From: ${chwName}

Please acknowledge in HealthLink.

- HealthLink`;
  
  return sendSMS(phoneNumber, message);
};

const sendPatientArrivedSMS = async (chwName, patientName, facilityName, phoneNumber) => {
  const message = `Hi ${chwName},

${patientName} has arrived at ${facilityName}.

You will be notified when treatment is complete.

- HealthLink`;
  
  return sendSMS(phoneNumber, message);
};

const sendOutcomeRecordedSMS = async (chwName, patientName, outcome, phoneNumber) => {
  const message = `Hi ${chwName},

Treatment outcome for ${patientName} has been recorded.

Outcome: ${outcome}

View details in HealthLink.

- HealthLink`;
  
  return sendSMS(phoneNumber, message);
};

module.exports = {
  sendSMS,
  sendReferralCreatedSMS,
  sendReferralReceivedSMS,
  sendPatientArrivedSMS,
  sendOutcomeRecordedSMS
};