const db = require("../models");
const _ = require("lodash");
const fs = require('fs');
const { Storage } = require('@google-cloud/storage');
const path = require('path');

// Model
const psdocmas = db.psdocmas;

// Constant
const constant = require("../constant/generalConfig");
const storage = new Storage();
const bucketName = process.env.BUCKET_NAME;

function retrieve_document(docfnm, type_ind, doc_type) {
  return new Promise(async (resolve, reject) => {
    let doc = await psdocmas.findOne({
      where: {
        psdocfnm: docfnm
      }, raw: true
    });

    if (doc) {
      // Format Path
      let document_type = "";
      if (doc_type && !_.isEmpty('' + doc_type)) document_type = doc_type;
      else document_type = doc.psdoctyp;

      let dir = await get_document_path(document_type);
      dir = dir + doc.psdocfnm;

      // Check Document Existence
      let exist = fs.existsSync(dir);
      if (exist) {
        if (type_ind) doc.type = await map_type(doc.psdocext);

        return resolve(doc)
      } else {
        console.log("File Object Not Found")
        return resolve(false)
      }
    } else {
      console.log("File Record Not Found");
      return resolve(false)
    }
  });
}

function move_document(docfnm, type) {
  return new Promise(async (resolve, reject) => {
    let doc = await psdocmas.findOne({
      where: {
        psdocfnm: docfnm
      }, raw: true
    });

    if (doc) {
      // Format Path
      let dir = await get_document_path(doc.psdoctyp);
      dir = dir + doc.psdocfnm;

      // Check Document Existence
      let exist = fs.existsSync(dir);
      if (exist) {
        let newPath = await get_document_path(type);
        newPath = newPath + "" + doc.psdocfnm;

        // Move Document
        fs.renameSync(dir, newPath);
        await psdocmas.update({
          psdoctyp: type
        }, {
          where: {
            id: doc.id
          }
        });
        return resolve(true);
      }
      else { return reject("NORECORDFOUND") }
    }
  })
}

function get_document_path(type) {
  return new Promise((resolve, reject) => {
    let DIR = "";
    if (type == 1) DIR = constant.documentTempPath;
    else if (type == 2) DIR = constant.bannerImagePath;
    else if (type == 3) DIR = constant.applicationDocument;
    else if (type == 4) DIR = constant.serverIconPath;
    else if (type == 5) DIR = constant.announcementImagePath;

    return resolve(DIR);
  })
}

function map_type(extension) {
  return new Promise((resolve, reject) => {
    extension = extension.replace(/./g, '');
    let type = "";

    if (extension == 'jpg' || extension == 'jpeg' || extension == 'png') type = "IMG"
    else type = "DOC";
    return resolve(type);
  })
}

function remove_document(docfnm) {
  return new Promise(async (resolve, reject) => {
    let doc = await psdocmas.findOne({
      where: {
        psdocfnm: docfnm
      }, raw: true
    });

    if (doc) {
      let dir = await get_document_path(parseInt(doc.psdoctyp));
      dir = dir + doc.psdocfnm;

      // Check Document Existence
      let exist = fs.existsSync(dir);
      if (exist) {
        fs.unlinkSync(dir);
      }

      await psdocmas.destroy({
        where: {
          id: doc.id
        }
      });

      return resolve(true);
    } else return resolve(false);
  })

}

function retrieve_document_cloud(docfnm) {
  return new Promise(async (resolve, reject) => {
    // Check File Exists -- Local
    let doc = await psdocmas.findOne({
      where: {
        psdocfnm: docfnm
      }, raw: true
    });
    if (!doc) return resolve(false);

    // Format Path
    let file_name = docfnm
    let file_path = await cloud_path_mapping(parseInt(doc.psdoctyp));
    if (file_path && !_.isEmpty('' + file_path)) {
      const [exists] = await storage.bucket(bucketName).file(file_path + docfnm).exists();
      if (exists) {
        // Generate the temporary public access link (signed URL)
        const [url] = await storage.bucket(bucketName).file(file_path + docfnm).getSignedUrl({
          action: 'read', // Read access
          expires: Date.now() + 3600 * 1000, // URL expires in 1 hour
        });

        return resolve(url);
      } else return resolve(false);
    } else return resolve(false);
  })
}

function  upload_document_cloud(file_name, file_type) {
  return new Promise(async (resolve, reject) => {
    let doc = await psdocmas.findOne({
      where: {
        psdocfnm: file_name
      }, raw: true
    });
    if (!doc) return resolve(false);

    // Check Local File Existence
    let local_file_path = await get_document_path(parseInt(doc.psdoctyp));
    if (!local_file_path) return resolve(false);

    let exists = fs.existsSync(local_file_path + doc.psdocfnm);
    if (!exists) return resolve(false);

    // Format Cloud Path
    let file_path = await cloud_path_mapping(file_type);
    if (file_path && !_.isEmpty('' + file_path)) {
      // Upload to Cloud
      await storage.bucket(bucketName).upload(local_file_path + file_name, {
        destination: file_path + "" + file_name, // The file path in the bucket, including the folder
      });

      // Update File Type
      await psdocmas.update({
        psdoctyp: file_type
      }, {
        where: {
          id: doc.id
        }
      });

      // Remove Local File
      fs.unlinkSync(local_file_path + file_name);
    }
    return resolve(true);
  })
}

function delete_document_cloud(file_name) {
  return new Promise(async (resolve, reject) => {
    let doc = await psdocmas.findOne({
      where: {
        psdocfnm: file_name
      }, raw: true
    });
    if (!doc) return resolve(false);

    // Format Cloud Path
    let file_path = await cloud_path_mapping(doc.psdoctyp);
    if (!file_path || _.isEmpty('' + file_path)) return resolve(false);

    const [exists] = await storage.bucket(bucketName).file(file_path + "" + file_name).exists();
    if (!exists) return resolve(false);

    await storage.bucket(bucketName).file(file_path + "" + file_name).delete();
    await psdocmas.destroy({
      where: {
        id: doc.id
      }
    });

    return resolve(true);
  })
}

function cloud_path_mapping(file_type) {
  return new Promise(async (resolve, reject) => {
    let folder_name = "";
    file_type = parseInt(file_type);
    switch (file_type) {
      case 6:
        folder_name = "agents/";
        break;
      case 7:
        folder_name = "contracts/";
        break;
      case 8:
        folder_name = "customers/";
        break;
      case 9:
        folder_name = "misc/";
        break;
    }

    return resolve(folder_name);
  })
}

module.exports = {
  retrieve_document,
  move_document,
  remove_document,
  retrieve_document_cloud,
  upload_document_cloud,
  delete_document_cloud
};
