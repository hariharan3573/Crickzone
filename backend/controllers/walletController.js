const walletService=require("../services/walletService");
const HTTP_STATUS=require("../constants/httpStatus");
const RESPONSE_MESSAGES=require("../constants/responseMessages");

async function getMyWallet(req,res,next){
    try{
        const userId=req.session.userId
        const wallet =await walletService.getMyWallet(userId);

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            data:wallet
        })
    }catch(error){
        return next(error)
    }
}


module.exports={getMyWallet}