const users = require("../models/users");
const HTTP_STATUS = require("../constants/httpStatus");

async function facebookLogin(token, session) {

    if (!token) {
        const error = new Error("Facebook token is required");
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

const response = await fetch(
    `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${token}`
);

const data = await response.json();

console.log("FACEBOOK DATA:", data);

    if (!response.ok || !data.id) {
        const error = new Error("Invalid Facebook login");
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const facebookId = data.id;
    const email = data.email;
    const name = data.name;
    const picture = data.picture?.data?.url;

    if (!email) {
        const error = new Error("Facebook email is not available");
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    let user = await users.findOne({ email });

    if (user) {

        if (user.isBlocked) {
            const error = new Error("your account has been blocked");
            error.statusCode = HTTP_STATUS.FORBIDDEN;
            throw error;
        }

        if (!user.facebookId) {
            user.facebookId = facebookId;
            await user.save();
        }

        session.userId = user._id;

        return user;
    }

    user = await users.create({
        name: name || "Facebook User",
        email: email,
        password: null,
        facebookId: facebookId,
        profileImage: picture || null,
        isVerified: true
    });

    session.userId = user._id;

    return user;
}

module.exports = {
    facebookLogin
};