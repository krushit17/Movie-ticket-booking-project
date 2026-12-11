const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

async function generateTicketPdfBuffer(ticket) {
    const qrPayload = JSON.stringify({
        code: ticket.bookingCode,
        movie: ticket.movieTitle,
        theatre: ticket.theatreName,
        city: ticket.city,
        seats: ticket.selectedSeats,
        showtime: ticket.showtimeDate
    });

    const qrPngBuffer = await QRCode.toBuffer(qrPayload, {
        width: 200,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' }
    });

    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: 'A5', margin: 28 });
        const chunks = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        const pageWidth = doc.page.width;

        // Top Emerald Brand Header
        doc.rect(0, 0, pageWidth, 86).fill('#0f172a');
        doc.rect(0, 82, pageWidth, 4).fill('#10b981');

        doc.fillColor('#10b981')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('KRUZX SHOW • OFFICIAL M-TICKET', 28, 22);

        doc.fillColor('#ffffff')
            .fontSize(18)
            .font('Helvetica-Bold')
            .text(ticket.movieTitle, 28, 40, { width: pageWidth - 150 });

        doc.fillColor('#94a3b8')
            .fontSize(9)
            .font('Helvetica')
            .text(`${ticket.language || 'English'} • ${ticket.format || '2D'}`, 28, 63);

        // Booking code badge on top-right
        doc.fillColor('#10b981')
            .fontSize(11)
            .font('Helvetica-Bold')
            .text(ticket.bookingCode, pageWidth - 130, 32, { width: 102, align: 'right' });

        doc.fillColor(ticket.status === 'cancelled' ? '#f43f5e' : '#cbd5e1')
            .fontSize(8)
            .font('Helvetica-Bold')
            .text(String(ticket.status || 'confirmed').toUpperCase(), pageWidth - 130, 50, {
                width: 102,
                align: 'right'
            });

        // Details section
        let y = 104;
        doc.fillColor('#0f172a');

        const drawRow = (label, value) => {
            doc.fillColor('#64748b').fontSize(8).font('Helvetica-Bold').text(label.toUpperCase(), 28, y);
            doc.fillColor('#0f172a').fontSize(10).font('Helvetica').text(value, 28, y + 11, { width: pageWidth - 180 });
            y += 32;
        };

        drawRow('Theatre & Location', `${ticket.theatreName} (${ticket.city})`);
        drawRow('Screen', ticket.screenName || 'Audi 1');
        drawRow('Showtime', new Date(ticket.showtimeDate).toLocaleString('en-IN'));
        drawRow('Seats', (ticket.selectedSeats || []).join(', '));
        drawRow('Guest', `${ticket.customerName} (${ticket.email})`);

        // QR Code on the right
        doc.roundedRect(pageWidth - 142, 108, 114, 130, 8).strokeColor('#cbd5e1').lineWidth(1).stroke();
        doc.image(qrPngBuffer, pageWidth - 135, 115, { width: 100, height: 100 });
        doc.fillColor('#334155')
            .fontSize(8)
            .font('Helvetica-Bold')
            .text(ticket.bookingCode, pageWidth - 142, 222, { width: 114, align: 'center' });

        // Divider
        y = Math.max(y + 6, 255);
        doc.moveTo(28, y).lineTo(pageWidth - 28, y).dash(4, { space: 3 }).strokeColor('#cbd5e1').stroke();
        doc.undash();
        y += 14;

        // INR Fare Summary
        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text('Payment Summary (INR)', 28, y);
        y += 18;

        const drawPriceLine = (label, val, bold = false) => {
            doc.fillColor(bold ? '#0f172a' : '#475569')
                .fontSize(bold ? 11 : 9)
                .font(bold ? 'Helvetica-Bold' : 'Helvetica')
                .text(label, 28, y);
            doc.text(`Rs. ${Number(val || 0).toFixed(2)}`, pageWidth - 140, y, { width: 112, align: 'right' });
            y += bold ? 20 : 15;
        };

        drawPriceLine('Tickets Subtotal', ticket.baseAmount ?? ticket.totalPaid);
        if (ticket.convenienceFee) drawPriceLine('Convenience Fee', ticket.convenienceFee);
        if (ticket.gstAmount) drawPriceLine('Integrated GST (18%)', ticket.gstAmount);
        drawPriceLine('Total Paid', ticket.totalPaid, true);

        if (ticket.paymentGatewayId) {
            y += 4;
            doc.fillColor('#64748b')
                .fontSize(8)
                .font('Helvetica')
                .text(
                    `Payment Ref: ${ticket.paymentGatewayId} (${String(ticket.paymentMethod || 'upi').toUpperCase()})`,
                    28,
                    y
                );
        }

        // Footer
        doc.fillColor('#94a3b8')
            .fontSize(8)
            .text('Present this QR M-Ticket PDF at the cinema entrance. Enjoy your show!', 28, doc.page.height - 40, {
                width: pageWidth - 56,
                align: 'center'
            });

        doc.end();
    });
}

module.exports = { generateTicketPdfBuffer };
