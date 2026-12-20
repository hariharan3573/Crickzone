const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");

const router=(req,res)=>{
    res.status(HTTP_STATUS.NOT_FOUND).json({"sucess":false,"message":RESPONSE_MESSAGES.ROUTE_NOT_FOUND});
}

module.exports=router;
