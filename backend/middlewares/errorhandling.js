const HTTP_STATUS = require("../constants/httpStatus");

const error=(err,req,res,next)=>{

    console.error(err)
    
    const statusCode=err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;

    res.status(statusCode).json({success:false,message:err.message})
    
}
module.exports=error;