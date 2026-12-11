const nodemailer = require('nodemailer');
const { generateTicketPdfBuffer } = require('./pdfTicketService');

let transporter = null;

function getTransporter() {
    if (transporter) return transporter;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!user || !pass) return null;

    transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass }
    });
    return transporter;
}

async function sendBookingEmail(to, ticket) {
    const mailer = getTransporter();
    if (!mailer) {
        return { sent: false, skipped: true };
    }

    const from = process.env.SMTP_FROM || `"Kruzx Show" <${process.env.SMTP_USER}>`;
    let attachments = [];
    try {
        const pdfBuffer = await generateTicketPdfBuffer(ticket);
        attachments = [{
            filename: `${ticket.bookingCode}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf'
        }];
    } catch (pdfErr) {
        console.warn(`PDF generation for email failed: ${pdfErr.message}`);
    }

    const mailOptions = {
        from,
        to,
        subject: `Tickets Confirmed (${ticket.bookingCode}) - ${ticket.movieTitle}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; background: #0f172a; color: #f8fafc; padding: 28px; border-radius: 14px; border: 1px solid #1e293b;">
                <h2 style="color: #10b981; margin-top: 0;">Booking Confirmed</h2>
                <p>Hi <strong>${ticket.customerName}</strong>,</p>
                <p>Your seats are confirmed for <strong>${ticket.movieTitle}</strong>. Your QR M-Ticket PDF is attached to this email.</p>
                <table style="width:100%; margin: 18px 0; border-collapse: collapse;">
                    <tr style="border-bottom: 1px solid #1e293b;">
                        <td style="padding: 8px 0; color: #94a3b8;">Booking Code</td>
                        <td style="padding: 8px 0; font-weight: bold; color: #10b981;">${ticket.bookingCode}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #1e293b;">
                        <td style="padding: 8px 0; color: #94a3b8;">Theatre</td>
                        <td style="padding: 8px 0;">${ticket.theatreName} (${ticket.city})</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #1e293b;">
                        <td style="padding: 8px 0; color: #94a3b8;">Screen &amp; Format</td>
                        <td style="padding: 8px 0;">${ticket.screenName} • ${ticket.format}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #1e293b;">
                        <td style="padding: 8px 0; color: #94a3b8;">Showtime</td>
                        <td style="padding: 8px 0;">${new Date(ticket.showtimeDate).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #1e293b;">
                        <td style="padding: 8px 0; color: #94a3b8;">Seats</td>
                        <td style="padding: 8px 0; font-weight: bold;">${ticket.selectedSeats.join(', ')}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #94a3b8;">Total Paid</td>
                        <td style="padding: 8px 0; font-weight: bold; color: #10b981;">₹${Number(ticket.totalPaid).toFixed(2)}</td>
                    </tr>
                </table>
                <p style="color: #94a3b8; font-size: 13px;">Show the attached PDF QR pass at the cinema entrance.</p>
            </div>
        `,
        attachments
    };

    try {
        await mailer.sendMail(mailOptions);
        return { sent: true };
    } catch (err) {
        console.warn(`Email delivery skipped/failed: ${err.message}`);
        return { sent: false, error: err.message };
    }
}

module.exports = { sendBookingEmail };
