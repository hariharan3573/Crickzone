const format=require("../models/format");
const products = require("../models/products");

async function adminGetFormat({search,page,limit,isActive}){
const filter={};

    if(isActive === "active"){
        filter.isActive=true
    }else if(isActive === "inactive"){
        filter.isActive = false
    }

if(search){
    filter.name={$regex:search,$options:"i"}
}

const [formats,totalformat]=await Promise.all([
    format.aggregate([
        {$match:filter},
        {$sort:{createdAt:-1}},
        {$skip:(page-1)*limit},
        {$limit:limit},
        {
            $lookup:{
                from:products.collection.name,
                localField:"_id",
                foreignField:"formatId",
                as:"formats"
            }
        },
        {$addFields:{formatCount:{$size:"$formats"}}},
        {$project:{formats:0}}
    ]),
    format.countDocuments(filter)
])

return {formats,totalformat}
}


async function formatNameExists(name,excludesId=null){
    const filter={name:name.trim()};

    if(excludesId){
        filter._id={$ne:excludesId}
    }

    const existingFormat= await format.findOne(filter).
    collation({locale:"en",strength:2});

    return Boolean(existingFormat)
}

async function adminAddFormat({name,icon,isActive}){
    return await format.create({name,icon,isActive,isDeleted: !isActive})
}

async function adminEditFormat(formatId,updates) {
    const existingFormat=await format.findById(formatId).
    select("icon")

    if(!existingFormat){
        return null;
    }

    const previousIcon=existingFormat.icon

    const updatedFormat=await format.findByIdAndUpdate(
        formatId,
        {$set:updates},
        {returnDocument:"after",runValidators:true}
    )

    if(!updatedFormat){
        return null;
    }

    return {updatedFormat,previousIcon}
}

async function adminDeleteFormat(formatId) {
    return await format.findOneAndUpdate(
        {_id:formatId,isActive:true,isDeleted:false},
        {$set:{isActive:false,isDeleted:true}},
        {returnDocument:"after",runValidators:true}
    )
}

async function adminRestoreFormat(formatId){
    return await format.findOneAndUpdate(
        {_id:formatId,isActive:false,isDeleted:true},
        {$set:{isDeleted:false,isActive:true}},
        {returnDocument:"after",runValidators:true}
    )
}

module.exports={adminGetFormat,formatNameExists,adminAddFormat,adminEditFormat,adminDeleteFormat,adminRestoreFormat}
