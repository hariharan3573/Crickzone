const Wallet = require("../models/wallet");
const walletTransaction=require("../models/walletTransaction");

async function getMyWallet(userId){
    const wallet=await Wallet.findOneAndUpdate(
        {userId:userId},
        {$setOnInsert:{userId:userId,walletBalance:0}},
        {new:true,upsert:true}
    )

    const recentTransaction=await walletTransaction.find(
        {walletId:wallet._id}
    ).select("transactionId createdAt type description amount balanceAfter orderId -_id")
    .sort({createdAt:-1})
    .limit(3)

    return{
        walletBalance:wallet.walletBalance,
        recentTransaction
    }
}

async function cancellationRefund(userId,order){
    const transactionId=`Cancel-Refund-${order._id}`
    const amount=order.finalTotal

    await Wallet.findOneAndUpdate(
        {userId},
        {$setOnInsert:{userId,walletBalance:0}},
        {new:true,upsert:true}
    )

    const wallet=await Wallet.findOneAndUpdate(
        {
            userId,
            refundedOrderId:{$ne:order._id}
        },
        {
            $inc:{walletBalance:amount},
            $addToSet:{refundedOrderId:order._id}
        },
        {new:true,runValidators:true}
    )

    if(!wallet){
        const existingWallet=await Wallet.findOne({userId})

        const existingTransaction=await walletTransaction.findOne({
            transactionId
        })

        if(existingTransaction){
            return existingTransaction
        }

        return await walletTransaction.create({
            walletId:existingWallet._id,
            transactionId,
            type:"Refund-Cancel",
            description:"order cancellation refund",
            amount,
            balanceBefore:existingWallet.walletBalance-amount,
            balanceAfter:existingWallet.walletBalance,
            paymentMethod:"WALLET",
            orderId:order._id

        })
    }

    const transaction=await walletTransaction.create({
        walletId:wallet._id,
        transactionId,
        type:"Refund-Cancel",
        description:"order cancellation refund",
        amount,
        balanceBefore:wallet.walletBalance-amount,
        balanceAfter:wallet.walletBalance,
        paymentMethod:"WALLET",
        orderId:order._id
    })

    return transaction
}


module.exports={getMyWallet,cancellationRefund}

