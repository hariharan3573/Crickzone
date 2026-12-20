const OtpVerification = require("../models/OtpVerification");
const users= require("../models/users");
const address=require("../models/Address")
const { sendOtpEmail } = require("./emailService");
const bcrypt= require("bcrypt");
const fs=require("fs");
const path=require("path");
const HTTP_STATUS = require("../constants/httpStatus");

async function getProfile(userId){

    const user=await users.findById(userId).select("-password");

    if(!user){
        const error=new Error("user not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    const addresses=await address.find({userId});

    return {...user.toObject(),addresses}
}

async function updateProfile(userId,name){

    if(!name || name.trim().length<2){
        const error=new Error("name must be least 2 characters");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const user=await users.findById(userId);

    if(!user){
        const error=new Error("user not found");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    user.name=name.trim();

    await user.save();

    return user;
}


async function emailChange(userId,newemail,session){

    if(!newemail || newemail.trim()===""){
        const error=new Error("email is required");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    newEmail=newemail.trim();

    const emailregex= /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailregex.test(newEmail)){
        const error=new Error("please enter a valid email");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const existinguser=await users.findOne({email:newEmail});

    if(existinguser){
        const error=new Error("the email is already used");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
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
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    if(otpRecord.expiresAt<new Date()){
        await OtpVerification.deleteOne({
            _id:otpRecord._id
        });

        const error=new Error("otp has expired");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    if(otpRecord.otp!==otp){
        const error=new Error("invalid otp");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const newEmail=session.updateEmail;

    if(!newEmail){
        const error=new Error("email is not found, please enter the email once more");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const existinguser= await users.findOne({
        email:newEmail
    });

    if(existinguser){
        const error=new Error("the email is already used");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const user=await users.findById(userId);

    if(!user){
        const error=new Error("user is not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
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
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    if(!newpassword){
        const error=new Error("new password is required");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    if(!confirmNewpassword){
        const error=new Error("confirm password is required");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    if(newpassword!==confirmNewpassword){
        const error=new Error("new password and confirm password is not match");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    if (currentpassword === newpassword) {
    const error = new Error("New password must be different from current password");
    error.statusCode = HTTP_STATUS.BAD_REQUEST;
    throw error;
}

    const user=await users.findById(userId);

    if(!user){
        const error=new Error("user not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    const passwordcorrect=await bcrypt.compare(currentpassword,user.password);

    if(!passwordcorrect){
        const error=new Error("curret password is incorrect");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const passwordRegax=/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

    if(!passwordRegax.test(newpassword)){
        const error=new Error("Password must contain at least 6 characters, one uppercase letter, one lowercase letter, one number and one special character")
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const hashedpassword=await bcrypt.hash(newpassword,10);

    user.password=hashedpassword;

    await user.save();
}


async function updateProfileImage(userId,file) {
    if(!file){
        const error=new Error("profile image is require");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const user=await users.findById(userId);

    if(!user){
        try{
            await fs.promises.unlink(file.path);
        }catch(error){
            console.log("failed to delete uploaded profile image:",error);
        }
        const error=new Error("user not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    const oldProfileImage=user.profileImage;

    user.profileImage=`/uploads/profiles/${file.filename}`;

    try{
        await user.save();
    }catch(error){
        try{
            await fs.promises.unlink(file.path);
        }catch(deleteError){
            console.error("failed to delete uploaded image:",deleteError);
        }
        throw error;
    }

    if(oldProfileImage){
        await deleteProfileImage(oldProfileImage)
    }

    return user;
    
}

async function deleteProfileImage(profileImage){
    const imagePath=getProfileImagePath(profileImage);

    if(!imagePath){
        return;
    }

    try{
        await fs.promises.unlink(imagePath);
    }catch(error){
        if(error.code!=="ENOENT"){
            console.log("failed to delete profile image:",error);
        }
    }
}

function getProfileImagePath(profileImage){
    if(!profileImage){
        return null;
    }

    const filename=path.basename(profileImage);

    return path.join(__dirname,"../uploads/profiles",filename);
}

async function deleteProfileImageFromProfile(userId){
    const user=await users.findById(userId);

    if(!user){
        const error=new Error("user not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    if(!user.profileImage){
        const error=new Error("profile image not found")
            error.statusCode=HTTP_STATUS.NOT_FOUND;
            throw error;
    }

    const oldProfileImage=user.profileImage;

    user.profileImage=null;

    await user.save();

    await deleteProfileImage(oldProfileImage);

    return user;

}


module.exports={getProfile,updateProfile,emailChange,verifyEmailChange,changepassword,updateProfileImage,deleteProfileImageFromProfile}