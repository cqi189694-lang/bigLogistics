import { Op } from "sequelize";
import models from "../models/index.js";

const { AppModuleTemplate } = models;

function now() {
  return new Date();
}

function toIso(value) {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapRow(row) {
  return {
    id: row.id,
    templateName: row.template_name,
    templateType: row.template_type || row.module_key,
    isDefault: row.is_default,
    content: row.template_content,
    createUser: row.create_user,
    createTime: toIso(row.create_time),
    updateTime: toIso(row.update_time),
    deleteFlag: row.delete_flag,
  };
}

function templateTypeWhere(scope, moduleKey, templateType) {
  return {
    scope,
    module_key: moduleKey,
    template_type: templateType || moduleKey,
    delete_flag: 0,
  };
}

export async function listGenericTemplates(scope, moduleKey) {
  const rows = await AppModuleTemplate.findAll({
    where: { scope, module_key: moduleKey, delete_flag: 0 },
    order: [["id", "DESC"]],
  });
  return rows.map(mapRow);
}

export async function createGenericTemplate(scope, moduleKey, payload) {
  const row = await AppModuleTemplate.create({
    scope,
    module_key: moduleKey,
    template_name: payload.templateName || `${moduleKey}-template-${Date.now()}`,
    template_type: payload.templateType || moduleKey,
    template_content: payload.content || { sections: [] },
    is_default: payload.isDefault ? 1 : 0,
    create_user: payload.createUser || "admin",
    create_time: now(),
    update_time: now(),
    delete_flag: 0,
  });
  if (payload.isDefault) {
    await AppModuleTemplate.update(
      { is_default: 0, update_time: now() },
      { where: { ...templateTypeWhere(scope, moduleKey, payload.templateType), id: { [Op.ne]: row.id } } }
    );
  }
  return mapRow(row);
}

export async function updateGenericTemplate(scope, moduleKey, id, payload) {
  const row = await AppModuleTemplate.findOne({
    where: { scope, module_key: moduleKey, id: Number(id), delete_flag: 0 },
  });
  if (!row) return null;

  await row.update({
    ...(payload.templateName !== undefined ? { template_name: payload.templateName } : {}),
    ...(payload.templateType !== undefined ? { template_type: payload.templateType } : {}),
    ...(payload.content !== undefined ? { template_content: payload.content } : {}),
    ...(payload.isDefault !== undefined ? { is_default: payload.isDefault ? 1 : 0 } : {}),
    ...(payload.deleteFlag !== undefined ? { delete_flag: payload.deleteFlag ? 1 : 0 } : {}),
    update_time: now(),
  });

  if (payload.isDefault === 1) {
    await AppModuleTemplate.update(
      { is_default: 0, update_time: now() },
      { where: { ...templateTypeWhere(scope, moduleKey, payload.templateType || row.template_type), id: { [Op.ne]: row.id } } }
    );
    await row.update({ is_default: 1, update_time: now() });
  }

  return mapRow(row);
}
