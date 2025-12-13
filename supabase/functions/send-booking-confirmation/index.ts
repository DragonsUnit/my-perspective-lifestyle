import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface BookingEmailRequest {
  email: string;
  customerName: string;
  destinationName: string;
  travelDate: string;
  returnDate: string;
  adults: number;
  children: number;
  extras: string[];
  totalPrice: number;
  bookingId: string;
}

const handler = async (req: Request): Promise<Response> => {
  console.log("send-booking-confirmation function called");
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const {
      email,
      customerName,
      destinationName,
      travelDate,
      returnDate,
      adults,
      children,
      extras,
      totalPrice,
      bookingId,
    }: BookingEmailRequest = await req.json();

    console.log("Sending confirmation email to:", email);

    const extrasText = extras.length > 0 
      ? extras.map(e => `• ${e}`).join('<br/>') 
      : 'No additional extras selected';

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f9; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 32px; text-align: center; }
          .header h1 { margin: 0; font-size: 28px; }
          .content { padding: 32px; }
          .booking-details { background: #f8fafc; border-radius: 12px; padding: 24px; margin: 20px 0; }
          .detail-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #e2e8f0; }
          .detail-row:last-child { border-bottom: none; }
          .detail-label { color: #64748b; font-weight: 500; }
          .detail-value { color: #1e293b; font-weight: 600; }
          .total { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 16px 24px; border-radius: 12px; margin-top: 20px; display: flex; justify-content: space-between; }
          .footer { text-align: center; padding: 24px; color: #64748b; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>✈️ Booking Confirmed!</h1>
            <p style="margin: 8px 0 0; opacity: 0.9;">Your adventure awaits</p>
          </div>
          <div class="content">
            <p>Hello <strong>${customerName || 'Traveler'}</strong>,</p>
            <p>Thank you for booking with Wanderlust! Your trip to <strong>${destinationName}</strong> has been confirmed.</p>
            
            <div class="booking-details">
              <h3 style="margin-top: 0; color: #1e293b;">Booking Details</h3>
              <div class="detail-row">
                <span class="detail-label">Booking ID</span>
                <span class="detail-value">${bookingId.slice(0, 8).toUpperCase()}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Destination</span>
                <span class="detail-value">${destinationName}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Travel Date</span>
                <span class="detail-value">${travelDate}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Return Date</span>
                <span class="detail-value">${returnDate}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Travelers</span>
                <span class="detail-value">${adults} Adults${children > 0 ? `, ${children} Children` : ''}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Extras</span>
                <span class="detail-value">${extrasText}</span>
              </div>
            </div>
            
            <div class="total">
              <span style="font-size: 18px;">Total Paid</span>
              <span style="font-size: 24px; font-weight: bold;">$${totalPrice.toLocaleString()}</span>
            </div>
            
            <p style="margin-top: 24px;">We'll send you more details about your trip as the departure date approaches. In the meantime, feel free to reach out if you have any questions!</p>
          </div>
          <div class="footer">
            <p>© 2024 Wanderlust Travel. All rights reserved.</p>
            <p>Questions? Contact us at support@wanderlust.com</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Wanderlust Travel <onboarding@resend.dev>",
        to: [email],
        subject: `🌍 Booking Confirmed - ${destinationName}`,
        html: emailHtml,
      }),
    });

    const emailData = await emailResponse.json();

    console.log("Email sent successfully:", emailData);

    return new Response(JSON.stringify({ success: true, emailData }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-booking-confirmation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
