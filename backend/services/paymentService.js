const crypto=require("crypto");
const razorpay=require("../config/razorpay");

async function createRazorpayOrder(amount,receipt){
    const amountPasie=Math.round(amount*100)

    if(!Number(amountPasie) || amountPasie < 100){
        return null
    }

    return razorpay.orders.create({
        amount:amountPasie,
        currency:"INR",
        receipt:String(receipt)
    })
}

function verifyPaymentSignature(orderId,paymentId,signature){
    const generatedSignature=crypto
    .createHmac("sha256",process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex")

    if(typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)){
        return false
    }

    const generatedBuffer=Buffer.from(generatedSignature,"hex");
    const receivedBuffer=Buffer.from(signature,"hex");

    return (
        crypto.timingSafeEqual(generatedBuffer, receivedBuffer)
    )
}

async function verifyPayment(paymentId,orderId,amount){
    const payment =await razorpay.payments.fetch(paymentId);

    return (
        payment.order_id === orderId && payment.amount === Math.round(amount * 100)
        && payment.currency === "INR" && payment.status === "captured"
    )
}

async function fetchRazorpayPayment(paymentId){
    return razorpay.payments.fetch(paymentId)
}

async function fetchRazorpayOrder(orderId){
    return razorpay.orders.fetch(orderId)
}

module.exports={createRazorpayOrder,verifyPaymentSignature,verifyPayment,fetchRazorpayOrder,fetchRazorpayPayment}