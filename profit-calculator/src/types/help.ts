// 帮助文档类型定义

export interface HelpItem {
  label?: string
  text: string
}

export interface HelpSection {
  title?: string
  icon?: string
  description?: string
  items?: HelpItem[]
  tips?: string
}

export interface HelpDoc {
  title: string
  sections: HelpSection[]
}
