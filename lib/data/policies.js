import { EMAIL, PHONE_DISPLAY, FSSAI } from '@/lib/config/site';

// Set to true once the owner has read these pages and checked the numbers (days, windows) are what the farm actually offers.
export const POLICIES_REVIEWED = false;

export const POLICIES = {
  shipping: {
    title: 'Shipping policy',
    body: [
      ['Where we ship', 'We ship from Amritsar, Punjab, to addresses across India that our courier partners serve. Enter your pincode in the cart to see whether we can deliver and what the delivery charge is.'],
      ['Delivery charge', 'Orders with an items total of ₹1,000 or more ship free. Below that, the courier charge for your pincode is added at checkout.'],
      ['How long it takes', 'We pack and hand over your order to the courier within 2 working days. Delivery usually takes 3 to 7 working days after that, depending on where you live. Remote pincodes can take longer.'],
      ['Packing', 'Honey is packed in glass jars, wrapped and boxed to survive the courier journey.'],
      ['Tracking', 'Once your order ships you can follow it on the Track order page with your order number and phone number.'],
      ['Questions', 'WhatsApp or call ' + PHONE_DISPLAY + ' or write to ' + EMAIL + '.'],
    ],
  },
  refunds: {
    title: 'Refund and return policy',
    body: [
      ['Food products', 'Because honey and eggs are food, we cannot take back opened or used products.'],
      ['Damaged or wrong item', 'If your parcel arrives broken, leaking or with the wrong item, tell us within 48 hours of delivery on WhatsApp ' + PHONE_DISPLAY + ' or at ' + EMAIL + ', with your order number and a clear photo or short video of the parcel and the product. We will send a replacement or refund the amount you paid for that item.'],
      ['Cancelling an order', 'You can cancel before the order is handed to the courier. Message us as soon as you can with your order number.'],
      ['How refunds are paid', 'Refunds for online payments go back to the original payment method. Your bank usually takes 5 to 7 working days to show it.'],
    ],
  },
  privacy: {
    title: 'Privacy policy',
    body: [
      ['What we collect', 'When you order we collect your name, mobile number, delivery address and what you ordered. We use it to confirm, pack, deliver and support your order.'],
      ['Who sees it', 'Your details are shared only with the services needed to complete your order: our courier partner (Shiprocket and the courier it assigns) and our payment provider (Razorpay) when you pay online. We never sell your details.'],
      ['Payments', 'Card, UPI and bank details are entered on Razorpay\'s secure window. We never see or store them.'],
      ['Your choices', 'Write to ' + EMAIL + ' to ask for a copy of your details or to have them deleted.'],
    ],
  },
  terms: {
    title: 'Terms of sale',
    body: [
      ['About us', 'Ahluwalia Farm, Amritsar, Punjab, India. FSSAI licence number ' + FSSAI + '.'],
      ['Prices', 'Prices are in Indian rupees and include the jar discount shown at checkout. We may change prices; the price you see when you place the order is the price you pay.'],
      ['Orders', 'An order is confirmed when we confirm it on WhatsApp or when your online payment succeeds. We may cancel and refund an order we cannot fulfil.'],
      ['Natural product', 'Raw honey is a natural product. Colour, taste and texture change with the flower and the season, and honey may crystallise over time. This is normal.'],
      ['Contact', PHONE_DISPLAY + ' · ' + EMAIL],
    ],
  },
};
