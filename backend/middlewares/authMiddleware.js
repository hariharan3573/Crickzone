const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGE=require("../constants/responseMessages")

function authMiddleware(req,res,next){

    res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.set("Pragma", "no-cache");
    res.set("Expires", "0");

    if(!req.session.userId){
        if(req.originalUrl.startsWith("/api")){
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success:false,
                message:RESPONSE_MESSAGE.UNAUTHORIZED
            })
        }
        return res.redirect("/login")
    }

    next();

}

module.exports=authMiddleware