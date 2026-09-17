const OtpVerification = require("../models/OtpVerification");
const users= require("../models/users");
const { sendOtpEmail } = require("./emailService");
const bcrypt= require("bcrypt");

async function getProfile(userId){

    const user=await users.findById(userId).select("-password");

    if(!user){
        const error=new Error("user not found");
        error.statusCode=404;
        throw error;
    }

    return user;
}

async function updateProfile(userId,name){

    if(!name || name.trim().length<2){
        const error=new Error("name must be least 2 characters");
        error.statusCode=400;
        throw error;
    }

    const user=await users.findById(userId);

    if(!user){
        const error=new Error("user not found");
        error.statusCode=400;
        throw error;
    }

    user.name=name.trim();

    await user.save();

    return user;
}


async function emailChange(userId,newemail,session){

    if(!newemail || newemail.trim()===""){
        const error=new Error("email is required");
        error.statusCode=400;
        throw error;
    }

    newEmail=newemail.trim();

    const emailregex= /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailregex.test(newEmail)){
        const error=new Error("please enter a valid email");
        error.statusCode=400;
        throw error;
    }

    const existinguser=await users.findOne({email:newEmail});

    if(existinguser){
        const error=new Error("the email is already used");
        error.statusCode=400;
        throw error;
    }

    const user=await users.findById(userId);

    if(!user){
        const error=new Error("please be login");
        error.statusCode=404;
        throw error;
    }

    const otp=Math.floor(100000+Math.random()*900000).toString();

    await OtpVerification.deleteMany({
        userId:userId,
        purpose:"email_change"
    });

    await OtpVerification.create({
        userId:userId,
        otp:otp,
        purpose:"email_change",
        createdAt:new Date(),
        expiresAt:new Date(Date.now()+5*60*1000)
    });

    session.updateEmail=newEmail;

    await sendOtpEmail(newEmail,otp);

}

async function verifyEmailChange(userId,otp,session){

    const otpRecord= await OtpVerification.findOne({
        userId:userId,
        purpose:"email_change"
    })

    if(!otpRecord){
        const error=new Error("enter the otp");
        error.statusCode=400;
        throw error;
    }

    if(otpRecord.expiresAt<new Date()){
        await OtpVerification.deleteOne({
            _id:otpRecord._id
        });

        const error=new Error("otp has expired");
        error.statusCode=400;
        throw error;
    }

    if(otpRecord.otp!==otp){
        const error=new Error("invalid otp");
        error.statusCode=400;
        throw error;
    }

    const newEmail=session.updateEmail;

    if(!newEmail){
        const error=new Error("email is not found, please enter the email once more");
        error.statusCode=400;
        throw error;
    }

    const existinguser= await users.findOne({
        email:newEmail
    });

    if(existinguser){
        const error=new Error("the email is already used");
        error.statusCode=400;
        throw error;
    }

    const user=await users.findById(userId);

    if(!user){
        const error=new Error("user is not found");
        error.statusCode=404;
        throw error;
    }

    user.email=newEmail;

    await user.save();

    await OtpVerification.deleteOne({
        _id:otpRecord._id
    });

    delete session.updateEmail;

    return user;
}

async function changepassword(userId,currentpassword,newpassword,confirmNewpassword){

    if(!currentpassword){
        const error=new Error("current password is required");
        error.statusCode=400;
        throw error;
    }

    if(!newpassword){
        const error=new Error("new password is required");
        error.statusCode=400;
        throw error;
    }

    if(!confirmNewpassword){
        const error=new Error("confirm password is required");
        error.statusCode=400;
        throw error;
    }

    if(newpassword!==confirmNewpassword){
        const error=new Error("new password and confirm password is not match");
        error.statusCode=400;
        throw error;
    }

    if (currentpassword === newpassword) {
    const error = new Error("New password must be different from current password");
    error.statusCode = 400;
    throw error;
}

    const user=await users.findById(userId);

    if(!user){
        const error=new Error("user not found");
        error.statusCode=404;
        throw error;
    }

    const passwordcorrect=await bcrypt.compare(currentpassword,user.password);

    if(!passwordcorrect){
        const error=new Error("curret password is incorrect");
        error.statusCode=400;
        throw error;
    }

    const passwordRegax=/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

    if(!passwordRegax.test(newpassword)){
        const error=new Error("Password must contain at least 6 characters, one uppercase letter, one lowercase letter, one number and one special character")
        error.statusCode=400;
        throw error;
    }

    const hashedpassword=await bcrypt.hash(newpassword,10);

    user.password=hashedpassword;

    await user.save();
}



module.exports={getProfile,updateProfile,emailChange,verifyEmailChange,changepassword}