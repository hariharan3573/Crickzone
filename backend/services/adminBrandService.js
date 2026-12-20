const Brand=require("../models/brand");
const products=require("../models/products")

async function adminGetBrand({search,page,limit,isActive}){
    const filter={};

    if(isActive === "active"){
        filter.isActive = true;
    }else if(isActive === "inactive"){
        filter.isActive=false
    }

    if(search){
        filter.name={$regex:search,$options:"i"}
    }

    const [brand,totalBrand]=await Promise.all([
        Brand.aggregate([
            {$match:filter},
            {$sort:{createdAt:-1}},
            {$skip:(page-1)*limit},
            {$limit:limit},
            {
                $lookup:{
                    from:products.collection.name,
                    localField:"_id",
                    foreignField:"brandId",
                    as:"brands"
                }
            },
            {$addFields:{brandCount:{$size:"$brands"}}},
            {$project:{brands:0}}
        ]),
        Brand.countDocuments(filter)
    ])

    return {brand,totalBrand}
}

async function brandNameExists(name,excludeId=null){
    const filter={name:name.trim()};

    if(excludeId){
        filter._id={$ne:excludeId}
    }

    const existingBrand= await Brand.findOne(filter).
    collation({locale:"en",strength:2});

    return Boolean(existingBrand);
}

async function adminAddBrand({name,logo,isActive}){
    return await Brand.create({name,logo,isActive,isDeleted:!isActive})
}

async function adminEditBrand(brandId,updates){
    const existingBrand= await Brand.findById(brandId).
    select("logo");

    if(!existingBrand){
        return null;
    }

    const previousLogo=existingBrand.logo

    const updatedBrand= await Brand.findByIdAndUpdate(
        brandId,
        {$set:updates},
        {returnDocument:"after",runValidators:true}
    )

    if(!updatedBrand){
        return null;
    }

    return {updatedBrand,previousLogo}

}

async function adminDeleteBrand(brandId){
    return await Brand.findOneAndUpdate(
        {_id:brandId,isActive:true,isDeleted:false},
        {$set:{isActive:false,isDeleted:true}},
        {returnDocument:"after",runValidators:true}
    )
}

async function adminRestoreBrand(brandId){
    return await Brand.findOneAndUpdate(
        {_id:brandId,isActive:false,isDeleted:true},
        {$set:{isDeleted:false,isActive:true}},
        {returnDocument:"after",runValidators:true}
    )
}



module.exports={adminGetBrand,adminAddBrand,brandNameExists,adminEditBrand,adminDeleteBrand,adminRestoreBrand};



