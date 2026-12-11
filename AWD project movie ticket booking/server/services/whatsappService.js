function buildBookingConfirmationText(ticket) {
    const dt = new Date(ticket.showtimeDate).toLocaleString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
    return [
        `🎟️ *Kruzx Show — Booking Confirmed!*`,
        `Booking Code: *${ticket.bookingCode}*`,
        `Movie: *${ticket.movieTitle}* (${ticket.format || '2D'} • ${ticket.language || 'English'})`,
        `Theatre: ${ticket.theatreName} (${ticket.city})`,
        `Screen: ${ticket.screenName}`,
        `Showtime: ${dt}`,
        `Seats: *${(ticket.selectedSeats || []).join(', ')}*`,
        `Total Paid: *₹${Number(ticket.totalPaid).toFixed(2)}*`,
        ``,
        `Show your QR M-Ticket at the cinema entrance. Enjoy your movie! 🍿`
    ].join('\n');
}

function buildWhatsAppShareUrl(ticket, phone = '') {
    const cleanDigits = String(phone || '').replace(/[^\d]/g, '');
    const target = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
    const text = encodeURIComponent(buildBookingConfirmationText(ticket));
    return target
        ? `https://wa.me/${target}?text=${text}`
        : `https://wa.me/?text=${text}`;
}

async function sendWhatsAppConfirmation(phone, ticket) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_WHATSAPP_FROM;

    if (!sid || !token || !from || !phone) {
        return { sent: false, skipped: true };
    }

    const digits = String(phone).replace(/[^\d]/g, '');
    if (digits.length < 10) {
        return { sent: false, error: 'Invalid phone number for WhatsApp.' };
    }
    const e164 = digits.length === 10 ? `+91${digits}` : `+${digits}`;

    const body = new URLSearchParams({
        From: from.startsWith('whatsapp:') ? from : `whatsapp:${from}`,
        To: `whatsapp:${e164}`,
        Body: buildBookingConfirmationText(ticket)
    });

    try {
        const auth = Buffer.from(`${sid}:${token}`).toString('base64');
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
            method: 'POST',
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: body.toString()
        });
        if (!res.ok) {
            const errText = await res.text();
            console.warn(`WhatsApp delivery failed: ${errText}`);
            return { sent: false, error: errText };
        }
        return { sent: true };
    } catch (err) {
        console.warn(`WhatsApp delivery error: ${err.message}`);
        return { sent: false, error: err.message };
    }
}

module.exports = {
    buildBookingConfirmationText,
    buildWhatsAppShareUrl,
    sendWhatsAppConfirmation
};
