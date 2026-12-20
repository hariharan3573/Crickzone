const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");

function adminAuth(req,res,next){

    res.set("Cache-Control","no-store, no-cache, must-revalidate, private");
    res.set("Pragma", "no-cache");
    res.set("Expires", "0");
    const isApiRequest = req.originalUrl.startsWith("/api/");

    if(!req.session.userId){
        if(!isApiRequest){
            return res.redirect("/admin/login");
        }
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
            success:false,
            message:RESPONSE_MESSAGES.UNAUTHORIZED
        });
    }

    if(req.session.role!=="admin"){
        if(!isApiRequest){
            return res.redirect("/admin/login");
        }
        return res.status(HTTP_STATUS.FORBIDDEN).json({
            success:false,
            message:RESPONSE_MESSAGES.FORBIDDEN
        });
    }
    next();
}

module.exports=adminAuth;