const users=require("../models/users")
const OtpVerification=require("../models/OtpVerification")
const emailService=require("./emailService")
const bcrypt=require("bcrypt")
const HTTP_STATUS = require("../constants/httpStatus")

async function signup(name,email,password){

    const existingUser=await users.findOne({email})

    if(existingUser){

        if(existingUser.isVerified){
            const error=new Error("email is already exisits");
            error.statusCode=HTTP_STATUS.BAD_REQUEST;
            throw error;
        }

        await OtpVerification.deleteOne({
            userId:existingUser._id,
            purpose:"signup"
        });

        const otp=Math.floor(100000+Math.random()*900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await OtpVerification.create({
            userId:existingUser._id,
            otp:otp,
            purpose:"signup",
            createdAt:new Date(),
            expiresAt:expiresAt
        });

        await emailService.sendOtpEmail(email,otp);

        return {
            user:existingUser,
            expiresAt: expiresAt
        };
    }

    const hashedpassword= await bcrypt.hash(password,10)

    const user=await users.create({
        name,
        email,
        password: hashedpassword
    })

    const otp=Math.floor(100000+Math.random()*900000).toString()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    

    await OtpVerification.create({
        userId:user._id,
        otp:otp,
        purpose:"signup",
        createdAt:new Date(),
        expiresAt:expiresAt
    })

    await emailService.sendOtpEmail(email,otp)

    return {
            user:user,
            expiresAt: expiresAt
        };

}


async function verifyOtp(email,otp,purpose,session){

    const user= await users.findOne({email})

    if (!user) {
    const error = new Error("Email not found");
    error.statusCode = HTTP_STATUS.NOT_FOUND;
    throw error;
}

    const otpRecord=await OtpVerification.findOne({
        userId:user._id,
        purpose:purpose
    });

    if(!otpRecord){
        const error=new Error("Invalid otp");
        error.statusCode=400;
        throw error
    }


    if(otpRecord.expiresAt<new Date()){
        const error = new Error("expired OTP");
        error.statusCode = 400;
        throw error;
    }

        if (otpRecord.otp !== otp) {
        const error = new Error("Invalid OTP");
        error.statusCode = 400;
        throw error;
    }


    if(purpose==="signup"){
        user.isVerified=true;
        await user.save();
    }

    if(purpose==="forgot_password"){
        session.passwordResetUserID=user._id;
    }

    await OtpVerification.deleteOne({
        _id:otpRecord._id
    })

    return user;
}


async function resendOtp(email,purpose){

    const user=await users.findOne({email});

    if (!user) {
    const error = new Error("Email not found");
    error.statusCode = HTTP_STATUS.NOT_FOUND;
    throw error;
}

    await OtpVerification.deleteOne({
        userId:user._id,
        purpose:purpose
    });

    const otp=Math.floor(100000+Math.random()*900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await OtpVerification.create({
        userId:user._id,
        otp:otp,
        purpose:purpose,
        createdAt:new Date(),
        expiresAt:expiresAt
    });

    await emailService.sendOtpEmail(email,otp);

return {
    user: user,
    expiresAt: expiresAt
};
}


async function forgotpassword(email){

    const user=await users.findOne({email});

    if(!user){
        const error=new Error("email is not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    const otp=Math.floor(100000+Math.random()*900000).toString();

    await OtpVerification.deleteOne({
        userId:user._id,
        purpose:"forgot_password"
    });

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await OtpVerification.create({
        userId:user._id,
        otp:otp,
        purpose:"forgot_password",
        createdAt:new Date(),
        expiresAt:expiresAt
    });

    await emailService.sendOtpEmail(email,otp);

        return {
        user:user,
        expiresAt:expiresAt
    };
}

async function resetpassword(newpassword,confirmNewpassword,session) {

    if(!newpassword){
        const error=new Error("new password is required");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

if (!passwordRegex.test(newpassword)) {
    const error = new Error(
        "Password must contain at least 6 characters, one uppercase letter, one lowercase letter, one number and one special character"
    );
    error.statusCode = HTTP_STATUS.BAD_REQUEST;
    throw error;
}

if(newpassword!==confirmNewpassword){
    const error=new Error("the newpassword not match confirmNewpassword");
    error.statusCode=HTTP_STATUS.BAD_REQUEST;
    throw error;
}

const user= await users.findById(session.passwordResetUserID);

if(!user){
    const error=new Error("user is not found");
    error.statusCode=HTTP_STATUS.UNAUTHORIZED;
    throw error;
}

const hashedpassword= await bcrypt.hash(newpassword,10);

user.password=hashedpassword

await user.save();

delete session.passwordResetUserID;

return user;

}


async function login(email,password,session) {
    
    const user=await users.findOne({email});

    if(!user){
        const error=new Error("invalid password or email");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    if(!user.password){
        const error=new Error("please login using your google or faceback account");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const ispassword=await bcrypt.compare(password,user.password);

    if(!ispassword){
        const error= new Error("invalid password or email");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    if(!user.isVerified){
        const error=new Error("please complete the signup otp");
        error.statusCode=403;
        throw error;
    }

    if(user.isBlocked){
        const error=new Error("your account has been blocked");
        error.statusCode=HTTP_STATUS.FORBIDDEN;
        throw error;
    }

    session.userId=user._id;
    // session.role = user.role;

    return user;
}


module.exports={signup,verifyOtp,resendOtp,forgotpassword,resetpassword,login}

