const {OAuth2Client}=require("google-auth-library");
const users=require("../models/users");
const HTTP_STATUS=require("../constants/httpStatus");

const client= new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function googleLogin(token,session){
    if(!token){
        const error=new Error("google token is required");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const ticket=await client.verifyIdToken({
        idToken:token,
        audience:process.env.GOOGLE_CLIENT_ID
    });

    const payload=ticket.getPayload();

    const{sub:googleId,email,name,picture}=payload;

    if(!email){
        const error=new Error("google email is not available");
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    let user=await users.findOne({email});

    if(user){
        if(user.isBlocked){
            const error=new Error("your account has been blocked");
            error.statusCode=HTTP_STATUS.FORBIDDEN;
            throw error;
        }

        if(!user.googleId){
            user.googleId=googleId;
            await user.save();
        }
        session.userId=user._id;
        return user;
    }

    user=await users.create({
        name:name || "Google User",
        email : email,
        password:null,
        googleId:googleId,
        profileImage:picture || null,
        isVerified: true
    });

    session.userId=user._id;

    return user
}

module.exports={googleLogin}
