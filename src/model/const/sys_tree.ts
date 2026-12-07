// 系统表数据
export const SystemTreeDatas = {
  title: '系统表',
  expand: false,
  children: [
    // 公司
    {
      key: 'sys_company',
      title: 'Sys_Company'
    },
    {
      key: 'sys_organization',
      title: 'Sys_Organization'
    },
    {
      key: 'sys_catalogue_role',
      title: 'Sys_CatalogueRole'
    },
    {
      key: 'sys_user',
      title: 'Sys_User'
    },
    {
      key: 'sys_user_character',
      title: 'Sys_UserCharacter'
    },
    // 图片目录
    {
      key: 'sys_pic',
      title: 'Sys_Pic'
    },
    // 文字向量
    {
      key: 'sys_text',
      title: 'Sys_Text'
    },
    {
      key: 'sys_userdefined',
      title: 'Sys_UserDefined'
    },
    // 自定义决策分析
    {
      key: 'sys_custom_analysis',
      title: 'Sys_CustomAnalysis'
    },
    // 看板
    {
      key: 'sys_board',
      title: 'Sys_Board'
    },
    {
      key: 'sys_custom_view',
      title: 'Sys_CustomView'
    },
    {
      key: 'sys_module_custom_view',
      title: 'Sys_ModuleCustomView'
    },
    // 记录锁
    {
      key: 'sys_recordlock',
      title: 'Sys_Recordlock'
    },
    // 提醒
    {
      key: 'sys_reminder',
      title: 'Sys_Reminder'
    },
    {
      key: 'sys_reminder_users',
      title: 'Sys_ReminderUsers'
    },
    // 模块目录表
    {
      key: 'sys_module_catalogue',
      title: 'Sys_ModuleCatalogue'
    },
    // 文档目录表
    {
      key: 'sys_document_catalogue',
      title: 'Sys_DocumentCatalogue'
    },
    // 文档
    {
      key: 'sys_document',
      title: 'Sys_Document'
    },
    {
      key: 'sys_character',
      title: 'Sys_Character'
    },
    // 报表模板
    {
      key: 'sys_report_template',
      title: 'Sys_ReportTemplate'
    },
    // 自动编号
    {
      key: 'sys_automaticidroles',
      title: 'Sys_Automaticidroles'
    },
    // 自动编号序号记录
    {
      key: 'sys_serialnumber',
      title: 'Sys_Serialnumber'
    },
    // 工作流
    {
      key: 'sys_workflow',
      title: 'Sys_Workflow'
    },
    {
      key: 'sys_workflow_task',
      title: 'Sys_WorkflowTask'
    },
    {
      key: 'sys_workflow_instance',
      title: 'Sys_WorkflowInstance'
    },
    {
      key: 'sys_workflow_spare',
      title: 'Sys_WorkflowSpare'
    },
    // 高级查询
    {
      key: 'sys_powerful_search',
      title: 'Sys_PowerfulSearch'
    },
    // 高级查询记录
    {
      key: 'sys_powerful_search_record',
      title: 'Sys_PowerfulSearchRecord'
    },
    // 输出
    {
      key: 'sys_log',
      title: 'Sys_Log'
    },
    {
      key: 'sys_share',
      title: 'Sys_Share'
    },
    // 聊天记录
    {
      key: 'chatlog',
      title: 'chatlog'
    },
    {
      key: 'lastchatlog',
      title: 'lastchatlog'
    },
    {
      key: 'groupchat',
      title: 'groupchat'
    },
    // 分词查询
    {
      key: 'SmartSearch',
      title: 'SmartSearch'
    },
    // 分词查询历史
    {
      key: 'SmartSearchHistory',
      title: 'SmartSearchHistory'
    },
    // 重建分词查询记录
    {
      key: 'SmartSearchRebuild',
      title: 'SmartSearchRebuild'
    }
  ]
};

// 系统表字段列表数据
export const SystemTreeChildrenDatas: Record<string, any> = {
  sys_company: [
    {
      rid: 'sys_company_sid',
      name: 'sid',
      title: 'Sys_Company.sid'
    },
    {
      rid: 'sys_company_rid',
      name: 'rid',
      title: 'Sys_Company.rid'
    },
    {
      rid: 'sys_company_name',
      name: 'name',
      title: 'Sys_Company.name'
    },
    {
      rid: 'sys_company_phone',
      name: 'phone',
      title: 'Sys_Company.phone'
    },
    {
      rid: 'sys_company_website',
      name: 'website',
      title: 'Sys_Company.website'
    }
  ],
  sys_organization: [
    {
      rid: 'sys_organization_sid',
      name: 'sid',
      title: 'Sys_Organization.sid'
    },
    {
      rid: 'sys_organization_rid',
      name: 'rid',
      title: 'Sys_Organization.rid'
    },
    {
      rid: 'sys_organization_cid',
      name: 'cid',
      title: 'Sys_Organization.cid'
    },
    {
      rid: 'sys_organization_pid',
      name: 'pid',
      title: 'Sys_Organization.pid'
    },
    {
      rid: 'sys_organization_name',
      name: 'name',
      title: 'Sys_Organization.name'
    }
  ],
  sys_catalogue_role: [
    {
      rid: 'sys_catalogue_role_sid',
      name: 'sid',
      title: 'Sys_Catalogue_Role.sid'
    },
    {
      rid: 'sys_catalogue_role_rid',
      name: 'rid',
      title: 'Sys_Catalogue_Role.rid'
    },
    {
      rid: 'sys_catalogue_role_cid',
      name: 'cid',
      title: 'Sys_Catalogue_Role.cid'
    },
    {
      rid: 'sys_catalogue_role_cat_id',
      name: 'cat_id',
      title: 'Sys_Catalogue_Role.cat_id'
    },
    {
      rid: 'sys_catalogue_role_kind',
      name: 'kind',
      title: 'Sys_Catalogue_Role.kind'
    },
    {
      rid: 'sys_catalogue_role_id',
      name: 'id',
      title: 'Sys_Catalogue_Role.id'
    },
    {
      rid: 'sys_catalogue_role_name',
      name: 'name',
      title: 'Sys_Catalogue_Role.name'
    },
    {
      rid: 'sys_catalogue_role_permissions',
      name: 'permissions',
      title: 'Sys_Catalogue_Role.permissions'
    }
  ],
  sys_user: [
    {
      rid: 'sys_user_sid',
      name: 'sid',
      title: 'Sys_User.sid'
    },
    {
      rid: 'sys_user_rid',
      name: 'rid',
      title: 'Sys_User.rid'
    },
    {
      rid: 'sys_user_cid',
      name: 'cid',
      title: 'Sys_User.cid'
    },
    {
      rid: 'sys_user_oid',
      name: 'oid',
      title: 'Sys_User.oid'
    },
    {
      rid: 'sys_user_username',
      name: 'username',
      title: 'Sys_User.username'
    },
    {
      rid: 'sys_user_password',
      name: 'password',
      title: 'Sys_User.password'
    },
    {
      rid: 'sys_user_realname',
      name: 'realname',
      title: 'Sys_User.realname'
    },
    {
      rid: 'sys_user_sex',
      name: 'sex',
      title: 'Sys_User.sex'
    },
    {
      rid: 'sys_user_mobile',
      name: 'mobile',
      title: 'Sys_User.mobile'
    },
    {
      rid: 'sys_user_email',
      name: 'email',
      title: 'Sys_User.email'
    },
    {
      rid: 'sys_user_isadmin',
      name: 'isadmin',
      title: 'Sys_User.isadmin'
    },
    {
      rid: 'sys_user_mgr',
      name: 'mgr',
      title: 'Sys_User.mgr'
    },
    {
      rid: 'sys_user_ctime',
      name: 'ctime',
      title: 'Sys_User.ctime'
    },
    {
      rid: 'sys_user_mtime',
      name: 'mtime',
      title: 'Sys_User.mtime'
    },
    {
      rid: 'sys_user_isforbid',
      name: 'isforbid',
      title: 'Sys_User.isforbid'
    },
    {
      rid: 'sys_user_memo',
      name: 'memo',
      title: 'Sys_User.memo'
    },
    {
      rid: 'sys_user_rank',
      name: 'rank',
      title: 'Sys_User.rank'
    }
  ],
  sys_user_character: [
    {
      rid: 'sys_user_character_sid',
      name: 'sid',
      title: 'Sys_User_Character.sid'
    },
    {
      rid: 'sys_user_character_rid',
      name: 'rid',
      title: 'Sys_User_Character.rid'
    },
    {
      rid: 'sys_user_character_cid',
      name: 'cid',
      title: 'Sys_User_Character.cid'
    },
    {
      rid: 'sys_user_character_user_id',
      name: 'user_id',
      title: 'Sys_User_Character.user_id'
    },
    {
      rid: 'sys_user_character_character_id',
      name: 'character_id',
      title: 'Sys_User_Character.character_id'
    }
  ],
  sys_pic: [
    {
      rid: 'sys_pic_id',
      name: 'id',
      title: 'Sys_Pic.id'
    },
    {
      rid: 'sys_pic_pic_tag',
      name: 'pic_tag',
      title: 'Sys_Pic.pic_tag'
    },
    {
      rid: 'sys_pic_pic_name',
      name: 'pic_name',
      title: 'Sys_Pic.pic_name'
    },
    {
      rid: 'sys_pic_pic_path',
      name: 'pic_path',
      title: 'Sys_Pic.pic_path'
    },
    {
      rid: 'sys_pic_pic_vector',
      name: 'pic_vector',
      title: 'Sys_Pic.pic_vector'
    },
    {
      rid: 'sys_pic_pic_rid',
      name: 'pic_rid',
      title: 'Sys_Pic.pic_rid'
    },
    {
      rid: 'sys_pic_gmt_create',
      name: 'gmt_create',
      title: 'Sys_Pic.gmt_create'
    }
  ],
  sys_text: [
    {
      rid: 'sys_text_id',
      name: 'id',
      title: 'Sys_Text.id'
    },
    {
      rid: 'sys_text_text_name',
      name: 'text_name',
      title: 'Sys_Text.text_name'
    },
    {
      rid: 'sys_text_text_url',
      name: 'text_url',
      title: 'Sys_Text.text_url'
    }
  ],
  sys_userdefined: [
    {
      rid: 'sys_userdefined_sid',
      name: 'sid',
      title: 'Sys_Userdefined.sid'
    },
    {
      rid: 'sys_userdefined_cid',
      name: 'cid',
      title: 'Sys_Userdefined.cid'
    },
    {
      rid: 'sys_userdefined_type',
      name: 'type',
      title: 'Sys_Userdefined.type'
    },
    {
      rid: 'sys_userdefined_data',
      name: 'data',
      title: 'Sys_Userdefined.data'
    }
  ],
  sys_custom_analysis: [
    {
      rid: 'sys_custom_analysis_sid',
      name: 'sid',
      title: 'Sys_Custom_Analysis.sid'
    },
    {
      rid: 'sys_custom_analysis_cid',
      name: 'cid',
      title: 'Sys_Custom_Analysis.cid'
    },
    {
      rid: 'sys_custom_analysis_rid',
      name: 'rid',
      title: 'Sys_Custom_Analysis.rid'
    },
    {
      rid: 'sys_custom_analysis_name',
      name: 'name',
      title: 'Sys_Custom_Analysis.name'
    },
    {
      rid: 'sys_custom_analysis_data',
      name: 'data',
      title: 'Sys_Custom_Analysis.data'
    },
    {
      rid: 'sys_custom_analysis_sort_id',
      name: 'sort_id',
      title: 'Sys_Custom_Analysis.sort_id'
    }
  ],
  sys_board: [
    {
      rid: 'sys_board_sid',
      name: 'sid',
      title: 'Sys_Board.sid'
    },
    {
      rid: 'sys_board_cid',
      name: 'cid',
      title: 'Sys_Board.cid'
    },
    {
      rid: 'sys_board_rid',
      name: 'rid',
      title: 'Sys_Board.rid'
    },
    {
      rid: 'sys_board_name',
      name: 'name',
      title: 'Sys_Board.name'
    },
    {
      rid: 'sys_board_data',
      name: 'data',
      title: 'Sys_Board.data'
    },
    {
      rid: 'sys_board_sort_id',
      name: 'sort_id',
      title: 'Sys_Board.sort_id'
    }
  ],
  sys_custom_view: [
    {
      rid: 'sys_custom_view_sid',
      name: 'sid',
      title: 'Sys_Custom_View.sid'
    },
    {
      rid: 'sys_custom_view_cid',
      name: 'cid',
      title: 'Sys_Custom_View.cid'
    },
    {
      rid: 'sys_custom_view_rid',
      name: 'rid',
      title: 'Sys_Custom_View.rid'
    },
    {
      rid: 'sys_custom_view_name',
      name: 'name',
      title: 'Sys_Custom_View.name'
    },
    {
      rid: 'sys_custom_view_data',
      name: 'data',
      title: 'Sys_Custom_View.data'
    }
  ],
  sys_module_custom_view: [
    {
      rid: 'sys_module_custom_view_sid',
      name: 'sid',
      title: 'Sys_Module_Custom_View.sid'
    },
    {
      rid: 'sys_module_custom_view_cid',
      name: 'cid',
      title: 'Sys_Module_Custom_View.cid'
    },
    {
      rid: 'sys_module_custom_view_rid',
      name: 'rid',
      title: 'Sys_Module_Custom_View.rid'
    },
    {
      rid: 'sys_module_custom_view_name',
      name: 'name',
      title: 'Sys_Module_Custom_View.name'
    }
  ],
  sys_recordlock: [
    {
      rid: 'sys_recordlock_sid',
      name: 'sid',
      title: 'Sys_Recordlock.sid'
    },
    {
      rid: 'sys_recordlock_cid',
      name: 'cid',
      title: 'Sys_Recordlock.cid'
    },
    {
      rid: 'sys_recordlock_uid',
      name: 'uid',
      title: 'Sys_Recordlock.uid'
    },
    {
      rid: 'sys_recordlock_recordid',
      name: 'recordid',
      title: 'Sys_Recordlock.recordid'
    },
    {
      rid: 'sys_recordlock_locktime',
      name: 'locktime',
      title: 'Sys_Recordlock.locktime'
    }
  ],
  sys_reminder: [
    {
      rid: 'sys_reminder_sid',
      name: 'sid',
      title: 'Sys_Reminder.sid'
    },
    {
      rid: 'sys_reminder_rid',
      name: 'rid',
      title: 'Sys_Reminder.rid'
    },
    {
      rid: 'sys_reminder_cid',
      name: 'cid',
      title: 'Sys_Reminder.cid'
    },
    {
      rid: 'sys_reminder_user_id',
      name: 'user_id',
      title: 'Sys_Reminder.user_id'
    },
    {
      rid: 'sys_reminder_module',
      name: 'module',
      title: 'Sys_Reminder.module'
    },
    {
      rid: 'sys_reminder_pid',
      name: 'pid',
      title: 'Sys_Reminder.pid'
    },
    {
      rid: 'sys_reminder_uids',
      name: 'uids',
      title: 'Sys_Reminder.uids'
    },
    {
      rid: 'sys_reminder_subject',
      name: 'subject',
      title: 'Sys_Reminder.subject'
    },
    {
      rid: 'sys_reminder_starttime',
      name: 'starttime',
      title: 'Sys_Reminder.starttime'
    },
    {
      rid: 'sys_reminder_remindtime',
      name: 'remindtime',
      title: 'Sys_Reminder.remindtime'
    },
    {
      rid: 'sys_reminder_finishtime',
      name: 'finishtime',
      title: 'Sys_Reminder.finishtime'
    },
    {
      rid: 'sys_reminder_dismissed',
      name: 'dismissed',
      title: 'Sys_Reminder.dismissed'
    },
    {
      rid: 'sys_reminder_memo',
      name: 'memo',
      title: 'Sys_Reminder.memo'
    },
    {
      rid: 'sys_reminder_timestamp',
      name: 'timestamp',
      title: 'Sys_Reminder.timestamp'
    }
  ],
  sys_reminder_users: [
    {
      rid: 'sys_reminder_users_sid',
      name: 'sid',
      title: 'Sys_Reminder_Users.sid'
    },
    {
      rid: 'sys_reminder_users_rid',
      name: 'rid',
      title: 'Sys_Reminder_Users.rid'
    },
    {
      rid: 'sys_reminder_users_cid',
      name: 'cid',
      title: 'Sys_Reminder_Users.cid'
    },
    {
      rid: 'sys_reminder_users_pid',
      name: 'pid',
      title: 'Sys_Reminder_Users.pid'
    },
    {
      rid: 'sys_reminder_users_uid',
      name: 'uid',
      title: 'Sys_Reminder_Users.uid'
    },
    {
      rid: 'sys_reminder_users_readed',
      name: 'readed',
      title: 'Sys_Reminder_Users.readed'
    },
    {
      rid: 'sys_reminder_users_isopt',
      name: 'isopt',
      title: 'Sys_Reminder_Users.isopt'
    },
    {
      rid: 'sys_reminder_users_explain',
      name: 'explain',
      title: 'Sys_Reminder_Users.explain'
    }
  ],
  sys_module_catalogue: [
    {
      rid: 'sys_module_catalogue_sid',
      name: 'sid',
      title: 'Sys_Module_Catalogue.sid'
    },
    {
      rid: 'sys_module_catalogue_cid',
      name: 'cid',
      title: 'Sys_Module_Catalogue.cid'
    },
    {
      rid: 'sys_module_catalogue_rid',
      name: 'rid',
      title: 'Sys_Module_Catalogue.rid'
    },
    {
      rid: 'sys_module_catalogue_pid',
      name: 'pid',
      title: 'Sys_Module_Catalogue.pid'
    },
    {
      rid: 'sys_module_catalogue_module',
      name: 'module',
      title: 'Sys_Module_Catalogue.module'
    },
    {
      rid: 'sys_module_catalogue_name',
      name: 'name',
      title: 'Sys_Module_Catalogue.name'
    }
  ],
  sys_document_catalogue: [
    {
      rid: 'sys_document_catalogue_sid',
      name: 'sid',
      title: 'Sys_Document_Catalogue.sid'
    },
    {
      rid: 'sys_document_catalogue_cid',
      name: 'cid',
      title: 'Sys_Document_Catalogue.cid'
    },
    {
      rid: 'sys_document_catalogue_rid',
      name: 'rid',
      title: 'Sys_Document_Catalogue.rid'
    },
    {
      rid: 'sys_document_catalogue_pid',
      name: 'pid',
      title: 'Sys_Document_Catalogue.pid'
    },
    {
      rid: 'sys_document_catalogue_uid',
      name: 'uid',
      title: 'Sys_Document_Catalogue.uid'
    },
    {
      rid: 'sys_document_catalogue_name',
      name: 'name',
      title: 'Sys_Document_Catalogue.name'
    },
    {
      rid: 'sys_document_catalogue_kind',
      name: 'kind',
      title: 'Sys_Document_Catalogue.kind'
    },
    {
      rid: 'sys_document_catalogue_extend',
      name: 'extend',
      title: 'Sys_Document_Catalogue.extend'
    },
    {
      rid: 'sys_document_catalogue_last_time',
      name: 'last_time',
      title: 'Sys_Document_Catalogue.last_time'
    },
    {
      rid: 'sys_document_catalogue_shared',
      name: 'shared',
      title: 'Sys_Document_Catalogue.shared'
    }
  ],
  sys_document: [
    {
      rid: 'sys_document_sid',
      name: 'sid',
      title: 'Sys_Document.sid'
    },
    {
      rid: 'sys_document_cid',
      name: 'cid',
      title: 'Sys_Document.cid'
    },
    {
      rid: 'sys_document_rid',
      name: 'rid',
      title: 'Sys_Document.rid'
    },
    {
      rid: 'sys_document_cat_id',
      name: 'cat_id',
      title: 'Sys_Document.cat_id'
    },
    {
      rid: 'sys_document_user_id',
      name: 'user_id',
      title: 'Sys_Document.user_id'
    },
    {
      rid: 'sys_document_file_name',
      name: 'file_name',
      title: 'Sys_Document.file_name'
    },
    {
      rid: 'sys_document_kind',
      name: 'kind',
      title: 'Sys_Document.kind'
    },
    {
      rid: 'sys_document_stored_path',
      name: 'stored_path',
      title: 'Sys_Document.stored_path'
    },
    {
      rid: 'sys_document_record_id',
      name: 'record_id',
      title: 'Sys_Document.record_id'
    },
    {
      rid: 'sys_document_module',
      name: 'module',
      title: 'Sys_Document.module'
    },
    {
      rid: 'sys_document_extension',
      name: 'extension',
      title: 'Sys_Document.extension'
    },
    {
      rid: 'sys_document_size',
      name: 'size',
      title: 'Sys_Document.size'
    },
    {
      rid: 'sys_document_stored_creation',
      name: 'creation',
      title: 'Sys_Document.creation'
    },
    {
      rid: 'sys_document_deleted',
      name: 'deleted',
      title: 'Sys_Document.deleted'
    },
    {
      rid: 'sys_document_mail_data',
      name: 'mail_data',
      title: 'Sys_Document.mail_data'
    }
  ],
  sys_character: [
    {
      rid: 'sys_character_sid',
      name: 'sid',
      title: 'Sys_Character.sid'
    },
    {
      rid: 'sys_character_cid',
      name: 'cid',
      title: 'Sys_Character.cid'
    },
    {
      rid: 'sys_character_rid',
      name: 'rid',
      title: 'Sys_Character.rid'
    },
    {
      rid: 'sys_character_cname',
      name: 'cname',
      title: 'Sys_Character.cname'
    },
    {
      rid: 'sys_character_cposition',
      name: 'cposition',
      title: 'Sys_Character.cposition'
    },
    {
      rid: 'sys_character_oid',
      name: 'oid',
      title: 'Sys_Character.oid'
    },
    {
      rid: 'sys_character_roles',
      name: 'roles',
      title: 'Sys_Character.roles'
    }
  ],
  sys_report_template: [
    {
      rid: 'sys_report_template_sid',
      name: 'sid',
      title: 'Sys_Report_Template.sid'
    },
    {
      rid: 'sys_report_template_cid',
      name: 'cid',
      title: 'Sys_Report_Template.cid'
    },
    {
      rid: 'sys_report_template_rid',
      name: 'rid',
      title: 'Sys_Report_Template.rid'
    },
    {
      rid: 'sys_report_template_templetname',
      name: 'templetname',
      title: 'Sys_Report_Template.templetname'
    },
    {
      rid: 'sys_report_template_templettype',
      name: 'templettype',
      title: 'Sys_Report_Template.templettype'
    },
    {
      rid: 'sys_report_template_filename',
      name: 'filename',
      title: 'Sys_Report_Template.filename'
    },
    {
      rid: 'sys_report_template_modelname',
      name: 'modelname',
      title: 'Sys_Report_Template.modelname'
    },
    {
      rid: 'sys_report_template_sort_id',
      name: 'sort_id',
      title: 'Sys_Report_Template.sort_id'
    }
  ],
  sys_automaticidroles: [
    {
      rid: 'sys_automaticidroles_sid',
      name: 'sid',
      title: 'Sys_Automaticidroles.sid'
    },
    {
      rid: 'sys_automaticidroles_cid',
      name: 'cid',
      title: 'Sys_Automaticidroles.cid'
    },
    {
      rid: 'sys_automaticidroles_rid',
      name: 'rid',
      title: 'Sys_Automaticidroles.rid'
    },
    {
      rid: 'sys_automaticidroles_field',
      name: 'field',
      title: 'Sys_Automaticidroles.field'
    },
    {
      rid: 'sys_automaticidroles_module',
      name: 'module',
      title: 'Sys_Automaticidroles.module'
    },
    {
      rid: 'sys_automaticidroles_expression',
      name: 'expression',
      title: 'Sys_Automaticidroles.expression'
    }
  ],
  sys_serialnumber: [
    {
      rid: 'sys_serialnumber_sid',
      name: 'sid',
      title: 'Sys_Serialnumber.sid'
    },
    {
      rid: 'sys_serialnumber_pid',
      name: 'pid',
      title: 'Sys_Serialnumber.pid'
    },
    {
      rid: 'sys_serialnumber_cid',
      name: 'cid',
      title: 'Sys_Serialnumber.cid'
    },
    {
      rid: 'sys_serialnumber_ctime',
      name: 'ctime',
      title: 'Sys_Serialnumber.ctime'
    },
    {
      rid: 'sys_serialnumber_module',
      name: 'module',
      title: 'Sys_Serialnumber.module'
    },
    {
      rid: 'sys_serialnumber_number',
      name: 'number',
      title: 'Sys_Serialnumber.number'
    },
    {
      rid: 'sys_serialnumber_keyword',
      name: 'keyword',
      title: 'Sys_Serialnumber.keyword'
    }
  ],
  sys_workflow: [
    {
      rid: 'sys_workflow_sid',
      name: 'sid',
      title: 'Sys_Workflow.sid'
    },
    {
      rid: 'sys_workflow_rid',
      name: 'rid',
      title: 'Sys_Workflow.rid'
    },
    {
      rid: 'sys_workflow_cid',
      name: 'cid',
      title: 'Sys_Workflow.cid'
    },
    {
      rid: 'sys_workflow_name',
      name: 'name',
      title: 'Sys_Workflow.name'
    },
    {
      rid: 'sys_workflow_module',
      name: 'module',
      title: 'Sys_Workflow.module'
    },
    {
      rid: 'sys_workflow_data',
      name: 'data',
      title: 'Sys_Workflow.data'
    }
  ],
  sys_workflow_task: [
    {
      rid: 'sys_workflow_task_sid',
      name: 'sid',
      title: 'Sys_Workflow_Task.sid'
    },
    {
      rid: 'sys_workflow_task_rid',
      name: 'rid',
      title: 'Sys_Workflow_Task.rid'
    },
    {
      rid: 'sys_workflow_task_cid',
      name: 'cid',
      title: 'Sys_Workflow_Task.cid'
    },
    {
      rid: 'sys_workflow_task_unit_name',
      name: 'unit_name',
      title: 'Sys_Workflow_Task.unit_name'
    },
    {
      rid: 'sys_workflow_task_unit_id',
      name: 'unit_id',
      title: 'Sys_Workflow_Task.unit_id'
    },
    {
      rid: 'sys_workflow_task_sender',
      name: 'sender',
      title: 'Sys_Workflow_Task.sender'
    },
    {
      rid: 'sys_workflow_task_executor',
      name: 'sid',
      title: 'Sys_Workflow_Task.sid'
    },
    {
      rid: 'sys_workflow_task_original_sender',
      name: 'original_sender',
      title: 'Sys_Workflow_Task.original_sender'
    },
    {
      rid: 'sys_workflow_task_original_executor',
      name: 'original_executor',
      title: 'Sys_Workflow_Task.original_executor'
    },
    {
      rid: 'sys_workflow_task_subject',
      name: 'subject',
      title: 'Sys_Workflow_Task.subject'
    },
    {
      rid: 'sys_workflow_task_create_time',
      name: 'create_time',
      title: 'Sys_Workflow_Task.create_time'
    },
    {
      rid: 'sys_workflow_task_finish_time',
      name: 'finish_time',
      title: 'Sys_Workflow_Task.finish_time'
    },
    {
      rid: 'sys_workflow_task_instance_id',
      name: 'instance_id',
      title: 'Sys_Workflow_Task.instance_id'
    },
    {
      rid: 'sys_workflow_task_tag',
      name: 'tag',
      title: 'Sys_Workflow_Task.tag'
    },
    {
      rid: 'sys_workflow_task_state',
      name: 'state',
      title: 'Sys_Workflow_Task.state'
    },
    {
      rid: 'sys_workflow_task_content',
      name: 'content',
      title: 'Sys_Workflow_Task.content'
    },
    {
      rid: 'sys_workflow_task_back_range',
      name: 'back_range',
      title: 'Sys_Workflow_Task.back_range'
    },
    {
      rid: 'sys_workflow_task_transmit_range',
      name: 'transmit_range',
      title: 'Sys_Workflow_Task.transmit_range'
    },
    {
      rid: 'sys_workflow_task_biz_kind',
      name: 'biz_kind',
      title: 'Sys_Workflow_Task.biz_kind'
    },
    {
      rid: 'sys_workflow_task_deleted',
      name: 'deleted',
      title: 'Sys_Workflow_Task.deleted'
    },
    {
      rid: 'sys_workflow_task_task_seq',
      name: 'task_seq',
      title: 'Sys_Workflow_Task.task_seq'
    },
    {
      rid: 'sys_workflow_task_ask',
      name: 'ask',
      title: 'Sys_Workflow_Task.ask'
    }
  ],
  sys_workflow_instance: [
    {
      rid: 'sys_workflow_instance_sid',
      name: 'sid',
      title: 'Sys_Workflow_Instance.sid'
    },
    {
      rid: 'sys_workflow_instance_rid',
      name: 'rid',
      title: 'Sys_Workflow_Instance.rid'
    },
    {
      rid: 'sys_workflow_instance_cid',
      name: 'cid',
      title: 'Sys_Workflow_Instance.cid'
    },
    {
      rid: 'sys_workflow_instance_uid',
      name: 'uid',
      title: 'Sys_Workflow_Instance.uid'
    },
    {
      rid: 'sys_workflow_instance_flow_name',
      name: 'flow_name',
      title: 'Sys_Workflow_Instance.flow_name'
    },
    {
      rid: 'sys_workflow_instance_module',
      name: 'module',
      title: 'Sys_Workflow_Instance.module'
    },
    {
      rid: 'sys_workflow_instance_record_id',
      name: 'record_id',
      title: 'Sys_Workflow_Instance.record_id'
    },
    {
      rid: 'sys_workflow_instance_key',
      name: 'key',
      title: 'Sys_Workflow_Instance.key'
    },
    {
      rid: 'sys_workflow_instance_subject',
      name: 'subject',
      title: 'Sys_Workflow_Instance.subject'
    },
    {
      rid: 'sys_workflow_instance_start_time',
      name: 'start_time',
      title: 'Sys_Workflow_Instance.start_time'
    },
    {
      rid: 'sys_workflow_instance_finish_time',
      name: 'finish_time',
      title: 'Sys_Workflow_Instance.finish_time'
    },
    {
      rid: 'sys_workflow_instance_description',
      name: 'description',
      title: 'Sys_Workflow_Instance.description'
    },
    {
      rid: 'sys_workflow_instance_data',
      name: 'data',
      title: 'Sys_Workflow_Instance.data'
    },
    {
      rid: 'sys_workflow_instance_state',
      name: 'state',
      title: 'Sys_Workflow_Instance.state'
    },
    {
      rid: 'sys_workflow_instance_last_flow_activity',
      name: 'last_flow_activity',
      title: 'Sys_Workflow_Instance.last_flow_activity'
    },
    {
      rid: 'sys_workflow_instance_current_flow_activity',
      name: 'current_flow_activity',
      title: 'Sys_Workflow_Instance.current_flow_activity'
    },
    {
      rid: 'sys_workflow_instance_latest_flow_action',
      name: 'latest_flow_action',
      title: 'Sys_Workflow_Instance.latest_flow_action'
    },
    {
      rid: 'sys_workflow_instance_deleted',
      name: 'deleted',
      title: 'Sys_Workflow_Instance.deleted'
    }
  ],
  sys_workflow_spare: [
    {
      rid: 'sys_workflow_spare_sid',
      name: 'sid',
      title: 'Sys_Workflow_Spare.sid'
    },
    {
      rid: 'sys_workflow_spare_cid',
      name: 'cid',
      title: 'Sys_Workflow_Spare.cid'
    },
    {
      rid: 'sys_workflow_spare_rid',
      name: 'rid',
      title: 'Sys_Workflow_Spare.rid'
    },
    {
      rid: 'sys_workflow_spare_start_time',
      name: 'start_time',
      title: 'Sys_Workflow_Spare.start_time'
    },
    {
      rid: 'sys_workflow_spare_end_time',
      name: 'end_time',
      title: 'Sys_Workflow_Spare.end_time'
    },
    {
      rid: 'sys_workflow_spare_user_id',
      name: 'user_id',
      title: 'Sys_Workflow_Spare.user_id'
    },
    {
      rid: 'sys_workflow_spare_spare_id',
      name: 'spare_id',
      title: 'Sys_Workflow_Spare.spare_id'
    }
  ],
  sys_powerful_search: [
    {
      rid: 'sys_powerful_search_sid',
      name: 'sid',
      title: 'Sys_Powerful_Search.sid'
    },
    {
      rid: 'sys_powerful_search_cid',
      name: 'cid',
      title: 'Sys_Powerful_Search.cid'
    },
    {
      rid: 'sys_powerful_search_rid',
      name: 'rid',
      title: 'Sys_Powerful_Search.rid'
    },
    {
      rid: 'sys_powerful_search_uid',
      name: 'uid',
      title: 'Sys_Powerful_Search.uid'
    },
    {
      rid: 'sys_powerful_search_module',
      name: 'module',
      title: 'Sys_Powerful_Search.module'
    },
    {
      rid: 'sys_powerful_search_name',
      name: 'name',
      title: 'Sys_Powerful_Search.name'
    },
    {
      rid: 'sys_powerful_search_current_table',
      name: 'current_table',
      title: 'Sys_Powerful_Search.current_table'
    },
    {
      rid: 'sys_powerful_search_data',
      name: 'data',
      title: 'Sys_Powerful_Search.data'
    }
  ],
  sys_powerful_search_record: [
    {
      rid: 'sys_powerful_search_record_sid',
      name: 'sid',
      title: 'Sys_Powerful_Search_Record.sid'
    },
    {
      rid: 'sys_powerful_search_record_cid',
      name: 'cid',
      title: 'Sys_Powerful_Search_Record.cid'
    },
    {
      rid: 'sys_powerful_search_record_rid',
      name: 'rid',
      title: 'Sys_Powerful_Search_Record.rid'
    },
    {
      rid: 'sys_powerful_search_record_uid',
      name: 'uid',
      title: 'Sys_Powerful_Search_Record.uid'
    },
    {
      rid: 'sys_powerful_search_record_module',
      name: 'module',
      title: 'Sys_Powerful_Search_Record.module'
    },
    {
      rid: 'sys_powerful_search_record_name',
      name: 'name',
      title: 'Sys_Powerful_Search_Record.name'
    },
    {
      rid: 'sys_powerful_search_record_color',
      name: 'color',
      title: 'Sys_Powerful_Search_Record.color'
    },
    {
      rid: 'sys_powerful_search_record_data',
      name: 'data',
      title: 'Sys_Powerful_Search_Record.data'
    }
  ],
  sys_log: [
    {
      rid: 'sys_log_sid',
      name: 'sid',
      title: 'Sys_Log.sid'
    },
    {
      rid: 'sys_log_cid',
      name: 'cid',
      title: 'Sys_Log.cid'
    },
    {
      rid: 'sys_log_rid',
      name: 'rid',
      title: 'Sys_Log.rid'
    },
    {
      rid: 'sys_log_uid',
      name: 'uid',
      title: 'Sys_Log.uid'
    },
    {
      rid: 'sys_log_kind',
      name: 'kind',
      title: 'Sys_Log.kind'
    },
    {
      rid: 'sys_log_key',
      name: 'key',
      title: 'Sys_Log.key'
    },
    {
      rid: 'sys_log_module',
      name: 'module',
      title: 'Sys_Log.module'
    },
    {
      rid: 'sys_log_pid',
      name: 'pid',
      title: 'Sys_Log.pid'
    },
    {
      rid: 'sys_log_ext',
      name: 'ext',
      title: 'Sys_Log.ext'
    },
    {
      rid: 'sys_log_ip',
      name: 'ip',
      title: 'Sys_Log.ip'
    },
    {
      rid: 'sys_log_ctime',
      name: 'ctime',
      title: 'Sys_Log.ctime'
    }
  ],
  sys_share: [
    {
      rid: 'sys_share_sid',
      name: 'sid',
      title: 'Sys_Share.sid'
    },
    {
      rid: 'sys_share_share_id',
      name: 'share_id',
      title: 'Sys_Share.share_id'
    },
    {
      rid: 'sys_share_validity',
      name: 'validity',
      title: 'Sys_Share.validity'
    },
    {
      rid: 'sys_share_secret',
      name: 'secret',
      title: 'Sys_Share.secret'
    },
    {
      rid: 'sys_share_kind',
      name: 'kind',
      title: 'Sys_Share.kind'
    },
    {
      rid: 'sys_share_pwd',
      name: 'pwd',
      title: 'Sys_Share.pwd'
    },
    {
      rid: 'sys_share_record_id',
      name: 'record_id',
      title: 'Sys_Share.record_id'
    },
    {
      rid: 'sys_share_additional',
      name: 'additional',
      title: 'Sys_Share.additional'
    },
    {
      rid: 'sys_share_permission',
      name: 'permission',
      title: 'Sys_Share.permission'
    },
    {
      rid: 'sys_share_user_id',
      name: 'user_id',
      title: 'Sys_Share.user_id'
    }
  ],
  chatlog: [
    {
      rid: 'chatlog_meta',
      name: 'meta',
      title: 'Chatlog.meta'
    },
    {
      rid: 'chatlog_rid',
      name: 'rid',
      title: 'Chatlog.rid'
    },
    {
      rid: 'chatlog_fromuid',
      name: 'fromuid',
      title: 'Chatlog.fromuid'
    },
    {
      rid: 'chatlog_fromusername',
      name: 'fromusername',
      title: 'Chatlog.fromusername'
    },
    {
      rid: 'chatlog_touid',
      name: 'touid',
      title: 'Chatlog.touid'
    },
    {
      rid: 'chatlog_tousername',
      name: 'tousername',
      title: 'Chatlog.tousername'
    },
    {
      rid: 'chatlog_msgcontent',
      name: 'msgcontent',
      title: 'Chatlog.msgcontent'
    },
    {
      rid: 'chatlog_ctime',
      name: 'ctime',
      title: 'Chatlog.ctime'
    },
    {
      rid: 'chatlog_readed',
      name: 'readed',
      title: 'Chatlog.readed'
    },
    {
      rid: 'chatlog_chattype',
      name: 'chattype',
      title: 'Chatlog.chattype'
    },
    {
      rid: 'chatlog_filename',
      name: 'filename',
      title: 'Chatlog.filename'
    },
    {
      rid: 'chatlog_filepath',
      name: 'filepath',
      title: 'Chatlog.filepath'
    },
    {
      rid: 'chatlog_linkmodulename',
      name: 'linkmodulename',
      title: 'Chatlog.linkmodulename'
    },
    {
      rid: 'chatlog_linkmodulerid',
      name: 'linkmodulerid',
      title: 'Chatlog.linkmodulerid'
    },
    {
      rid: 'chatlog_extension',
      name: 'extension',
      title: 'Chatlog.extension'
    },
    {
      rid: 'chatlog_filerid',
      name: 'filerid',
      title: 'Chatlog.filerid'
    },
    {
      rid: 'chatlog_extend',
      name: 'extend',
      title: 'Chatlog.extend'
    }
  ],
  lastchatlog: [
    {
      rid: 'lastchatlog_meta',
      name: 'meta',
      title: 'Lastchatlog.meta'
    },
    {
      rid: 'lastchatlog_rid',
      name: 'rid',
      title: 'Lastchatlog.rid'
    },
    {
      rid: 'lastchatlog_content',
      name: 'content',
      title: 'Lastchatlog.content'
    },
    {
      rid: 'lastchatlog_user',
      name: 'user',
      title: 'Lastchatlog.user'
    },
    {
      rid: 'lastchatlog_ctime',
      name: 'ctime',
      title: 'Lastchatlog.ctime'
    }
  ],
  groupchat: [
    {
      rid: 'groupchat_meta',
      name: 'meta',
      title: 'Groupchat.meta'
    },
    {
      rid: 'groupchat_rid',
      name: 'rid',
      title: 'Groupchat.rid'
    },
    {
      rid: 'groupchat_groupname',
      name: 'groupname',
      title: 'Groupchat.groupname'
    },
    {
      rid: 'groupchat_groupmembersuid',
      name: 'groupmembersuid',
      title: 'Groupchat.groupmembersuid'
    }
  ],
  SmartSearch: [
    {
      rid: 'SmartSearch_meta',
      name: 'meta',
      title: 'SmartSearch.meta'
    },
    {
      rid: 'SmartSearch_rid',
      name: 'rid',
      title: 'SmartSearch.rid'
    },
    {
      rid: 'SmartSearch_record_id',
      name: 'record_id',
      title: 'SmartSearch.record_id'
    },
    {
      rid: 'SmartSearch_record_user',
      name: 'record_user',
      title: 'SmartSearch.record_user'
    },
    {
      rid: 'SmartSearch_description',
      name: 'description',
      title: 'SmartSearch.description'
    },
    {
      rid: 'SmartSearch_tags',
      name: 'tags',
      title: 'SmartSearch.tags'
    },
    {
      rid: 'SmartSearch_module',
      name: 'module',
      title: 'SmartSearch.module'
    },
    {
      rid: 'SmartSearch_type',
      name: 'type',
      title: 'SmartSearch.type'
    },
    {
      rid: 'SmartSearch_hot',
      name: 'hot',
      title: 'SmartSearch.hot'
    },
    {
      rid: 'SmartSearch_create_time',
      name: 'create_time',
      title: 'SmartSearch.create_time'
    },
    {
      rid: 'SmartSearch_update_time',
      name: 'update_time',
      title: 'SmartSearch.update_time'
    }
  ],
  SmartSearchHistory: [
    {
      rid: 'SmartSearchHistory_meta',
      name: 'meta',
      title: 'SmartSearchHistory.meta'
    },
    {
      rid: 'SmartSearchHistory_rid',
      name: 'rid',
      title: 'SmartSearchHistory.rid'
    },
    {
      rid: 'SmartSearchHistory_record_user',
      name: 'record_user',
      title: 'SmartSearchHistory.record_user'
    },
    {
      rid: 'SmartSearchHistory_description',
      name: 'description',
      title: 'SmartSearchHistory.description'
    },
    {
      rid: 'SmartSearchHistory_create_time',
      name: 'create_time',
      title: 'SmartSearchHistory.create_time'
    },
    {
      rid: 'SmartSearchHistory_update_time',
      name: 'update_time',
      title: 'SmartSearchHistory.update_time'
    }
  ],
  SmartSearchRebuild: [
    {
      rid: 'SmartSearchRebuild_meta',
      name: 'meta',
      title: 'SmartSearchRebuild.meta'
    },
    {
      rid: 'SmartSearchRebuild_rid',
      name: 'rid',
      title: 'SmartSearchRebuild.rid'
    },
    {
      rid: 'SmartSearchRebuild_record_id',
      name: 'record_id',
      title: 'SmartSearchRebuild.record_id'
    },
    {
      rid: 'SmartSearchRebuild_module',
      name: 'module',
      title: 'SmartSearchRebuild.module'
    }
  ]
};

// 系统填充数据
export const SysOptions = [
  { value: '%UserID%', label: '%UserID%' },
  { value: '%UserName%', label: '%UserName%' },
  { value: '%Date%', label: '%Date%' },
  { value: '%Datetime%', label: '%Datetime%' },
  { value: '%Department%', label: '%Department%' }
];
