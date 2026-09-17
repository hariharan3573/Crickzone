const nodemailer=require("nodemailer");

const transportor= nodemailer.createTransport({
    service:"gmail",
    auth:{
        user:process.env.MY_EMAIL_ID,
        pass:process.env.MY_APP_PASSWORD
    }
});

async function sendOtpEmail(email,otp){
    await transportor.sendMail({
        from:process.env.user,
        to:email,
        subject:"CrickZone OTP Verification",
        text:`your CrickZone OTP is ${otp}.It is valid for 5 minutes.`
    })
}

module.exports={sendOtpEmail}