<template>
  <div>
    <a-modal
      ref="editModalRef"
      :width="state.isFullscreen ? '100vw' : '55vw'"
      title="条件配置"
      v-model:open="state.open"
      :destroy-on-close="true"
      :wrap-style="{ overflow: 'hidden' }"
      :bodyStyle="state.bodyStyle"
      :style="state.overlayStyle"
      :centered="true"
      @ok="goBackSave"
      @cancel="goBackOnly"
    >
      <template #closeIcon>
        <div class="modal-close-x">
          <CustomIcon
            :name="state.isFullscreen ? 'quxiaoquanping1' : 'quanping'"
            size="16"
            :title="state.isFullscreen ? '取消全屏' : '打开全屏'"
            style="margin-right: 5px; fill: #1890ff"
            @click="openFullScreenModal($event)"
          ></CustomIcon>
          <CloseOutlined @click="goBackOnly" />
        </div>
      </template>
      <div>
        <a-button
          class="m-b-10"
          type="primary"
          size="small"
          @click="addExpress"
        >
          <PlusOutlined />
          添加任务
        </a-button>
        <a-form
          v-if="state.configData.config"
          ref="configFormRef"
          name="configForm"
          :model="state.configData"
        >
          <a-collapse
            v-model:activeKey="state.activeKey"
            :bordered="false"
            :collapsible="'icon'"
            @change="onCollapseChange"
          >
            <template #expandIcon="{ isActive }">
              <CaretRightOutlined :rotate="isActive ? 90 : 0" />
            </template>
            <a-collapse-panel
              v-for="(express, exIndex) in state.configData.config.ifElseList"
              :key="exIndex"
              class="collapse-item"
              :style="{
                backgroundColor:
                  app.darkMode === 'dark' ? token.colorBgLayout : '#f7f7f7'
              }"
            >
              <template v-slot:header>
                <div class="flex">
                  <div
                    style="font-weight: bold; margin-right: 5px"
                    v-if="!state.isChangeHeader"
                  >
                    {{ express.name }}
                  </div>
                  <template v-else>
                    <a-input
                      size="small"
                      v-model:value="express.name"
                      placeholder="标题"
                      @blur="state.isChangeHeader = false"
                      @pressEnter="state.isChangeHeader = false"
                    ></a-input>
                  </template>
                  <EditOutlined
                    :style="{ color: '#1890ff' }"
                    @click.prevent.stop="
                      state.isChangeHeader = !state.isChangeHeader
                    "
                  />
                </div>
              </template>
              <template #extra>
                <a-space>
                  <CopyOutlined
                    title="复制"
                    :style="{ color: '#1890ff' }"
                    @click="copyExpress(express, exIndex)"
                  />
                  <a-popconfirm
                    title="是否确认删除该配置，一旦删除无法恢复，是否继续？"
                    ok-text="确定"
                    cancel-text="取消"
                    placement="left"
                    @confirm="removeExpress(exIndex)"
                  >
                    <DeleteOutlined title="删除" :style="{ color: 'red' }" />
                  </a-popconfirm>
                </a-space>
              </template>
              <div class="trigger-row">
                <a-form-item
                  class="trigger-row__item"
                  name="mode"
                  label="运算模式"
                >
                  <a-select
                    v-model:value="express.mode"
                    placeholder="运算模式"
                    style="min-width: 60px"
                    allow-clear
                  >
                    <a-select-option
                      v-for="data in constState.modeConst"
                      :key="data.Value"
                      :value="data.Value"
                      >{{ data.Text }}</a-select-option
                    >
                  </a-select>
                </a-form-item>
                <a-form-item
                  class="trigger-row__item"
                  name="trigger"
                  label="触发器"
                >
                  <a-select
                    v-model:value="express.trigger"
                    mode="multiple"
                    style="min-width: 100px"
                    placeholder="触发器"
                    :dropdownMatchSelectWidth="false"
                    :maxTagCount="2"
                    allow-clear
                  >
                    <a-select-option
                      v-for="data in constState.triggerConst"
                      :key="data.Value"
                      :value="data.Value"
                      >{{ data.Text }}</a-select-option
                    >
                  </a-select>
                </a-form-item>
                <a-form-item
                  v-if="
                    express.trigger?.includes(
                      'EVT_RECORDSET_AFTER_FIELD_CHANGED'
                    )
                  "
                  class="trigger-row__item trigger-row__item--field"
                  name="triggerFields"
                  label="触发字段"
                >
                  <div class="trigger-field-wrap">
                    <a-button
                      class="trigger-field-btn"
                      type="link"
                      size="small"
                      @click="openTriggerFieldsModal(express)"
                    >
                      请选择
                    </a-button>
                    <div class="trigger-field-tags">
                      <a-tag
                        v-for="item in express.triggerFields"
                        :key="item"
                        color="green"
                        closable
                        class="trigger-field-tag"
                        @close="removeTriggerFields(express, item)"
                        >{{ item }}</a-tag
                      >
                    </div>
                  </div>
                </a-form-item>
              </div>
              <a-tag color="#2db7f5" class="m-b-8">当满足以下条件时：</a-tag>
              <a-table
                size="small"
                :columns="columns"
                :data-source="express.ifList"
                :row-selection="rowSelection"
                :rowKey="(item: any) => item.key"
                :expandedRowKeys="state.expandedRowKeys"
                @expandedRowsChange="expandedRowsChange"
              >
                <template #bodyCell="{ column, text, record, index }">
                  <template v-if="column.dataIndex === 'index'">
                    {{ record.index }}
                  </template>
                  <template v-else-if="column.dataIndex === 'mode'">
                    <template v-if="record.children?.length">
                      <a-select
                        v-model:value="record[column.dataIndex]"
                        placeholder="运算模式"
                        allow-clear
                        @change="onModeChange($event, record)"
                      >
                        <a-select-option
                          v-for="data in constState.modeConst"
                          :key="data.Value"
                          :value="data.Value"
                          >{{ data.Text }}</a-select-option
                        >
                      </a-select>
                    </template>
                    <template v-else>{{
                      modeFilter(record[column.dataIndex])
                    }}</template>
                  </template>
                  <!-- <template v-else-if="column.dataIndex === 'dataSource'">
                    <a-select
                      v-model:value="record[column.dataIndex]"
                      placeholder="数据源"
                      :dropdownMatchSelectWidth="false"
                    >
                      <a-select-option
                        v-for="data in constState.dataSourceConst"
                        :key="data.Value"
                        :value="data.Value"
                        >{{ data.Text }}</a-select-option
                      >
                    </a-select>
                  </template> -->
                  <template v-else-if="column.dataIndex === 'dataField'">
                    <a-input-group compact style="display: flex">
                      <a-input
                        v-model:value="record[column.dataIndex]"
                        placeholder="数据字段"
                        allow-clear
                      ></a-input>
                      <a-button
                        @click="
                          openSelectModal(record, exIndex, index, 'dataField')
                        "
                      >
                        <template #icon><EllipsisOutlined /></template>
                      </a-button>
                    </a-input-group>
                  </template>
                  <template v-else-if="column.dataIndex === 'logicalSymbol'">
                    <a-select
                      v-model:value="record[column.dataIndex]"
                      placeholder="运算符"
                      :dropdownMatchSelectWidth="false"
                      allow-clear
                      :disabled="
                        record?.dataType === 'dtBoolean' ||
                        record?.dataField.split('.')?.[1] === 'workflow_state'
                      "
                    >
                      <a-select-option
                        v-for="data in constState.logicalConst"
                        :key="data.Value"
                        :value="data.Value"
                        >{{ data.Text }}</a-select-option
                      >
                    </a-select>
                  </template>
                  <template v-else-if="column.dataIndex === 'dataValue'">
                    <FormField
                      v-model:dataValue="record[column.dataIndex]"
                      :selectType="calcDataValueSelectType(record)"
                      :type="calcType(record)"
                      :dataType="record?.dataType"
                      :curModule="curModule"
                    ></FormField>
                  </template>
                  <template v-else-if="column.dataIndex === 'action'">
                    <a-space>
                      <a-typography-link
                        ><PlusCircleOutlined @click="addChildGroup(record)"
                      /></a-typography-link>
                      <a-typography-link
                        ><MinusCircleOutlined
                          @click="removeChildGroup(express, record, index)"
                      /></a-typography-link>
                    </a-space>
                    <!-- <a-button
                      size="small"
                      type="link"
                      @click="addChildGroup(record)"
                    >
                      <PlusOutlined />
                      分组
                    </a-button> -->
                  </template>
                </template>
              </a-table>
              <!-- <a-button
                class="m-l-10"
                size="small"
                type="link"
                @click="addIfGroup(express)"
              >
                <PlusOutlined />
                分组
              </a-button> -->
              <!-- <div
                v-for="(ifGroup, groupIndex) in express.ifGroups"
                :key="groupIndex"
              >
                <a-divider orientation="left" :plain="true"
                  >{{ ifGroup.groupName }}：
                  <a-radio-group v-model:value="ifGroup.mode">
                    <a-radio
                      v-for="data in constState.modeConst"
                      :key="data.Value"
                      :value="data.Value"
                      >{{ data.Text }}</a-radio
                    >
                  </a-radio-group>
                </a-divider> -->
              <div>
                <!-- <a-timeline
                  v-for="(ifDto, ifIndex) in express.ifList"
                  :key="ifIndex"
                >
                  <a-timeline-item>
                    <template #dot>
                      {{ ifDto.name + (ifIndex + 1) }}:
                    </template>
                    <a-space style="display: flex" align="start">
                      <span class="description">当</span>
                      <a-form-item name="dataSource">
                        <a-select
                          v-model:value="ifDto.dataSource"
                          placeholder="数据源"
                          :dropdownMatchSelectWidth="false"
                        >
                          <a-select-option
                            v-for="data in constState.dataSourceConst"
                            :key="data.Value"
                            :value="data.Value"
                            >{{ data.Text }}</a-select-option
                          >
                        </a-select>
                      </a-form-item>
                      <span class="description width-60">数据存在</span>
                      <a-form-item name="dataField">
                        <a-input-group compact style="display: flex">
                          <a-input
                            v-model:value="ifDto.dataField"
                            placeholder="数据字段"
                            allow-clear
                          ></a-input>
                          <a-button
                            @click="
                              openSelectModal(ifIndex, exIndex, 'dataField')
                            "
                          >
                            <template #icon><EllipsisOutlined /></template>
                          </a-button>
                        </a-input-group>
                      </a-form-item>
                      <a-form-item name="logicalSymbol">
                        <a-select
                          v-model:value="ifDto.logicalSymbol"
                          placeholder="运算符"
                          :dropdownMatchSelectWidth="false"
                        >
                          <a-select-option
                            v-for="data in constState.logicalConst"
                            :key="data.Value"
                            :value="data.Value"
                            >{{ data.Text }}</a-select-option
                          >
                        </a-select>
                      </a-form-item>
                      <a-form-item name="dataValue">
                        <a-input
                          v-model:value="ifDto.dataValue"
                          placeholder="数据值"
                          allow-clear
                        ></a-input>
                      </a-form-item>
                      <span class="description">时</span>
                      <MinusCircleOutlined
                        style="margin-top: 8px"
                        @click="removeIfCondition(exIndex, ifIndex)"
                      /> </a-space
                  ></a-timeline-item>
                </a-timeline> -->
                <a-form-item style="margin-left: 8px">
                  <a-button
                    type="dashed"
                    block
                    @click="addIfCondition(exIndex)"
                  >
                    <PlusOutlined />
                    添加条件表达式
                  </a-button>
                </a-form-item>
              </div>
              <!-- </div> -->
              <a-tag color="#87d068">就执行：</a-tag>
              <div :id="'matched-timeline-' + exIndex" class="m-t-15">
                <a-timeline
                  v-for="(exeDto, exeIndex) in express.matchedList"
                  :key="exeIndex"
                >
                  <a-timeline-item
                    ><a-space style="display: flex" align="start">
                      <a-tooltip title="按住拖拽行">
                        <HolderOutlined class="exe-handler" />
                      </a-tooltip>
                      <a-form-item name="action">
                        <a-select
                          v-model:value="exeDto.action"
                          placeholder="动作类型"
                          :dropdownMatchSelectWidth="false"
                          allow-clear
                          @change="handleExecuteAction($event, exeDto)"
                        >
                          <a-select-option
                            v-for="data in constState.actionConst"
                            :key="data.Value"
                            :value="data.Value"
                            >{{ data.Text }}</a-select-option
                          >
                        </a-select>
                      </a-form-item>
                      <span
                        v-if="
                          exeDto.action !== 'fill' &&
                          exeDto.action !== 'formula'
                        "
                        class="description width-50"
                        >调整,使</span
                      >
                      <span v-else class="description width-50">执行,</span>
                      <!-- <a-form-item name="controlObject">
                        <a-select
                          v-model:value="exeDto.controlObject"
                          mode="multiple"
                          style="min-width: 120px"
                          placeholder="操作对象"
                          :dropdownMatchSelectWidth="false"
                          allow-clear
                        >
                          <a-select-option
                            v-for="data in constState.exeObjectConst"
                            :key="data.Value"
                            :value="data.Value"
                            >{{ data.Text }}</a-select-option
                          >
                        </a-select>
                      </a-form-item>
                      <span class="description">的</span> -->
                      <a-form-item
                        name="controlData"
                        v-if="exeDto.action !== 'fill'"
                      >
                        <a-input-group compact style="display: flex">
                          <a-input
                            v-model:value="exeDto.controlData"
                            placeholder="操控数据"
                            allow-clear
                          ></a-input>
                          <a-button
                            @click="
                              openSelectModal(
                                exeDto,
                                exIndex,
                                exeIndex,
                                'matched-controlData'
                              )
                            "
                          >
                            <template #icon><EllipsisOutlined /></template>
                          </a-button>
                        </a-input-group>
                      </a-form-item>
                      <!-- 辅助数据属性 -->
                      <a-form-item
                        name="controlDataProps"
                        v-if="
                          exeDto.action === 'style' &&
                          (exeDto.controlType === 'childT' ||
                            exeDto.controlType === 'mainF' ||
                            exeDto.controlType === 'childF')
                        "
                      >
                        <div style="display: flex">
                          <span class="description width-30">的</span>
                          <a-select
                            v-model:value="exeDto.controlDataProps"
                            :dropdownMatchSelectWidth="false"
                            placeholder="辅助属性"
                            allow-clear
                          >
                            <a-select-option :value="'label'"
                              >标签</a-select-option
                            >
                            <a-select-option
                              v-if="exeDto.controlType !== 'childT'"
                              :value="'value'"
                              >字段</a-select-option
                            >
                            <a-select-option v-else :value="'row'"
                              >行</a-select-option
                            >
                          </a-select>
                        </div>
                      </a-form-item>
                      <a-form-item name="controlProps">
                        <template v-if="exeDto.action === 'style'">
                          <a-select
                            v-model:value="exeDto.controlProps"
                            :dropdownMatchSelectWidth="false"
                            placeholder="操作属性"
                            allow-clear
                          >
                            <a-select-option
                              v-for="data in constState.styleConst"
                              :key="data.Value"
                              :value="data.Value"
                              :disabled="
                                (exeDto.controlType === 'module' ||
                                  exeDto.controlType === 'childT') &&
                                (data.Value === 'borderColor' ||
                                  data.Value === 'borderWidth')
                              "
                              >{{ data.Text }}</a-select-option
                            >
                          </a-select>
                        </template>
                      </a-form-item>
                      <template v-if="exeDto.action !== 'fill'">
                        <span
                          v-if="exeDto.action === 'formula'"
                          class="description width-30"
                          >等于</span
                        >
                        <span v-else class="description width-30">变为</span>
                      </template>
                      <a-form-item name="changeData">
                        <template v-if="exeDto.action === 'style'">
                          <template v-if="calcColor(exeDto)">
                            <color-picker
                              v-model:pureColor="exeDto.changeData"
                              v-model:gradientColor="gradientColor"
                            />
                          </template>
                          <template
                            v-else-if="exeDto.controlProps === 'fontWeight'"
                          >
                            <a-select
                              v-model:value="exeDto.changeData"
                              :dropdownMatchSelectWidth="false"
                              placeholder="数据值"
                              allow-clear
                            >
                              <a-select-option
                                v-for="data in constState.fontWeightConst"
                                :key="data.Value"
                                :value="data.Value"
                                >{{ data.Text }}</a-select-option
                              >
                            </a-select>
                          </template>
                          <template v-else>
                            <a-input-group compact style="display: flex">
                              <a-input-number
                                v-model:value="exeDto.changeData"
                                :min="0"
                                placeholder="请输入数值"
                              />
                              <a-button>
                                <template #icon>px</template>
                              </a-button>
                            </a-input-group>
                          </template>
                        </template>
                        <template v-else-if="exeDto.action === 'changeCaption'">
                          <a-auto-complete
                            style="width: 200px"
                            v-model:value="exeDto.changeData"
                            :options="languageOptions"
                            placeholder="请选择"
                            allow-clear
                            :filter-option="filterOption"
                          />
                        </template>
                        <template v-else-if="exeDto.action === 'changeValue'">
                          <FormField
                            v-model:dataValue="exeDto.changeData"
                            :selectType="'system'"
                            :type="
                              calcType({
                                dataType: exeDto.params?.dataType,
                                dataField: exeDto.controlData
                              })
                            "
                            :dataType="exeDto.params?.dataType"
                            :curModule="curModule"
                          ></FormField>
                          <!-- <a-auto-complete
                            style="width: 200px"
                            v-model:value="exeDto.changeData"
                            :options="sysOptions"
                            placeholder="请选择"
                            allow-clear
                            :filter-option="filterOption2"
                          /> -->
                        </template>
                        <template
                          v-else-if="
                            exeDto.action &&
                            [
                              'visible',
                              'required',
                              'readonly',
                              'disabled'
                            ].includes(exeDto.action)
                          "
                        >
                          <a-switch v-model:checked="exeDto.changeData" />
                        </template>
                        <template v-else-if="exeDto.action === 'fill'">
                          <a-select
                            v-model:value="exeDto.changeData"
                            :dropdownMatchSelectWidth="false"
                            placeholder="数据填充"
                            allow-clear
                          >
                            <a-select-option
                              v-for="data in state.curModule?.module?.Fills"
                              :key="data.name"
                              :value="data.name"
                              >{{ data.name }}</a-select-option
                            >
                          </a-select>
                        </template>
                        <template v-else-if="exeDto.action === 'formula'">
                          <a-input-group compact style="display: flex">
                            <a-input
                              v-model:value="exeDto.changeData"
                              placeholder="计算公式"
                              allow-clear
                            ></a-input>
                            <a-button
                              @click="
                                openSelectModal(
                                  exeDto,
                                  exIndex,
                                  exeIndex,
                                  'formula_changeData'
                                )
                              "
                            >
                              <template #icon><EllipsisOutlined /></template>
                            </a-button>
                          </a-input-group>
                        </template>
                        <template v-else>
                          <a-input
                            v-model:value="exeDto.changeData"
                            placeholder="值"
                            allow-clear
                          ></a-input>
                        </template>
                      </a-form-item>
                      <span
                        class="description width-80"
                        v-if="exeDto.action === 'fill'"
                        >挂在字段</span
                      >
                      <a-form-item
                        name="controlData"
                        v-if="exeDto.action === 'fill'"
                      >
                        <a-input-group compact style="display: flex">
                          <a-input
                            v-model:value="exeDto.controlData"
                            placeholder="操控数据"
                            allow-clear
                          ></a-input>
                          <a-button
                            @click="
                              openSelectModal(
                                exeDto,
                                exIndex,
                                exeIndex,
                                'matched-controlData'
                              )
                            "
                          >
                            <template #icon><EllipsisOutlined /></template>
                          </a-button>
                        </a-input-group>
                      </a-form-item>
                      <span
                        class="description width-30"
                        v-if="exeDto.action === 'fill'"
                        >上</span
                      >
                      <MinusCircleOutlined
                        class="m-t-8"
                        title="删除"
                        @click="
                          removeExecuteCondition(exeIndex, exIndex, 'matched')
                        "
                      />
                      <CopyOutlined
                        class="m-t-8"
                        title="复制"
                        @click="
                          copyExecuteCondition(exeIndex, exIndex, 'matched')
                        "
                      /> </a-space
                  ></a-timeline-item>
                </a-timeline>
              </div>
              <a-form-item style="margin-left: 8px">
                <a-button
                  type="dashed"
                  block
                  @click="addExecuteCondition(exIndex, 'matched')"
                >
                  <PlusOutlined />
                  添加执行语句
                </a-button>
              </a-form-item>
              <a-tag color="#f50">否则：</a-tag>
              <div :id="'unmatched-timeline-' + exIndex" class="m-t-8">
                <a-timeline
                  v-for="(unmatchedDto, unIndex) in express.unmatchedList"
                  :key="unIndex"
                >
                  <a-timeline-item
                    ><a-space style="display: flex" align="start">
                      <a-tooltip title="按住拖拽行">
                        <HolderOutlined class="exe-handler" />
                      </a-tooltip>
                      <a-form-item name="action">
                        <a-select
                          v-model:value="unmatchedDto.action"
                          placeholder="动作类型"
                          :dropdownMatchSelectWidth="false"
                          allow-clear
                          @change="handleExecuteAction($event, unmatchedDto)"
                        >
                          <a-select-option
                            v-for="data in constState.actionConst"
                            :key="data.Value"
                            :value="data.Value"
                            >{{ data.Text }}</a-select-option
                          >
                        </a-select>
                      </a-form-item>
                      <span
                        v-if="
                          unmatchedDto.action !== 'fill' &&
                          unmatchedDto.action !== 'formula'
                        "
                        class="description width-50"
                        >调整,使</span
                      >
                      <span v-else class="description width-50">执行,</span>
                      <!-- <a-form-item name="controlObject">
                        <a-select
                          v-model:value="unmatchedDto.controlObject"
                          mode="multiple"
                          style="min-width: 120px"
                          placeholder="操作对象"
                          :dropdownMatchSelectWidth="false"
                          allow-clear
                        >
                          <a-select-option
                            v-for="data in constState.exeObjectConst"
                            :key="data.Value"
                            :value="data.Value"
                            >{{ data.Text }}</a-select-option
                          >
                        </a-select>
                      </a-form-item>
                      <span class="description">的</span> -->
                      <a-form-item
                        name="controlData"
                        v-if="unmatchedDto.action !== 'fill'"
                      >
                        <a-input-group compact style="display: flex">
                          <a-input
                            v-model:value="unmatchedDto.controlData"
                            placeholder="操控数据"
                            allow-clear
                          ></a-input>
                          <a-button
                            @click="
                              openSelectModal(
                                unmatchedDto,
                                exIndex,
                                unIndex,
                                'unmatched-controlData'
                              )
                            "
                          >
                            <template #icon><EllipsisOutlined /></template>
                          </a-button>
                        </a-input-group>
                      </a-form-item>
                      <a-form-item
                        name="controlDataProps"
                        v-if="
                          unmatchedDto.action === 'style' &&
                          (unmatchedDto.controlType === 'childT' ||
                            unmatchedDto.controlType === 'mainF' ||
                            unmatchedDto.controlType === 'childF')
                        "
                      >
                        <div style="display: flex">
                          <span class="description width-30">的</span>
                          <a-select
                            v-model:value="unmatchedDto.controlDataProps"
                            :dropdownMatchSelectWidth="false"
                            placeholder="辅助属性"
                            allow-clear
                          >
                            <a-select-option :value="'label'"
                              >标签</a-select-option
                            >
                            <a-select-option
                              v-if="unmatchedDto.controlType !== 'childT'"
                              :value="'value'"
                              >字段</a-select-option
                            >
                            <a-select-option v-else :value="'row'"
                              >行</a-select-option
                            >
                          </a-select>
                        </div>
                      </a-form-item>
                      <a-form-item name="controlProps">
                        <template v-if="unmatchedDto.action === 'style'">
                          <a-select
                            v-model:value="unmatchedDto.controlProps"
                            :dropdownMatchSelectWidth="false"
                            placeholder="操作属性"
                          >
                            <a-select-option
                              v-for="data in constState.styleConst"
                              :key="data.Value"
                              :value="data.Value"
                              >{{ data.Text }}</a-select-option
                            >
                          </a-select>
                        </template>
                      </a-form-item>
                      <template v-if="unmatchedDto.action !== 'fill'">
                        <span
                          v-if="unmatchedDto.action === 'formula'"
                          class="description width-30"
                          >等于</span
                        >
                        <span v-else class="description width-30">变为</span>
                      </template>
                      <a-form-item name="changeData">
                        <template v-if="unmatchedDto.action === 'style'">
                          <template v-if="calcColor(unmatchedDto)">
                            <color-picker
                              v-model:pureColor="unmatchedDto.changeData"
                              v-model:gradientColor="gradientColor"
                            />
                          </template>
                          <template
                            v-else-if="
                              unmatchedDto.controlProps === 'fontWeight'
                            "
                          >
                            <a-select
                              v-model:value="unmatchedDto.changeData"
                              :dropdownMatchSelectWidth="false"
                              placeholder="数据值"
                              allow-clear
                            >
                              <a-select-option
                                v-for="data in constState.fontWeightConst"
                                :key="data.Value"
                                :value="data.Value"
                                >{{ data.Text }}</a-select-option
                              >
                            </a-select>
                          </template>
                          <template v-else>
                            <a-input-group compact style="display: flex">
                              <a-input-number
                                v-model:value="unmatchedDto.changeData"
                                :min="0"
                                placeholder="请输入数值"
                              />
                              <a-button>
                                <template #icon>px</template>
                              </a-button>
                            </a-input-group>
                          </template>
                        </template>
                        <template
                          v-else-if="unmatchedDto.action === 'changeCaption'"
                        >
                          <a-auto-complete
                            style="width: 200px"
                            v-model:value="unmatchedDto.changeData"
                            :options="languageOptions"
                            placeholder="请选择"
                            allow-clear
                            :filter-option="filterOption"
                          />
                        </template>
                        <template
                          v-else-if="unmatchedDto.action === 'changeValue'"
                        >
                          <FormField
                            v-model:dataValue="unmatchedDto.changeData"
                            :selectType="'system'"
                            :type="
                              calcType({
                                dataType: unmatchedDto.params?.dataType,
                                dataField: unmatchedDto.controlData
                              })
                            "
                            :dataType="unmatchedDto.params?.dataType"
                            :curModule="curModule"
                          ></FormField>
                          <!-- <a-auto-complete
                            style="width: 200px"
                            v-model:value="unmatchedDto.changeData"
                            :options="sysOptions"
                            placeholder="请选择"
                            allow-clear
                            :filter-option="filterOption2"
                          /> -->
                        </template>
                        <template
                          v-else-if="
                            unmatchedDto.action &&
                            [
                              'visible',
                              'required',
                              'readonly',
                              'disabled'
                            ].includes(unmatchedDto.action)
                          "
                        >
                          <a-switch v-model:checked="unmatchedDto.changeData" />
                        </template>
                        <template v-else-if="unmatchedDto.action === 'fill'">
                          <a-select
                            v-model:value="unmatchedDto.changeData"
                            :dropdownMatchSelectWidth="false"
                            placeholder="数据填充"
                            allow-clear
                          >
                            <a-select-option
                              v-for="data in state.curModule?.module?.Fills"
                              :key="data.name"
                              :value="data.name"
                              >{{ data.name }}</a-select-option
                            >
                          </a-select>
                        </template>
                        <template v-else-if="unmatchedDto.action === 'formula'">
                          <a-input-group compact style="display: flex">
                            <a-input
                              v-model:value="unmatchedDto.changeData"
                              placeholder="计算公式"
                              allow-clear
                            ></a-input>
                            <a-button
                              @click="
                                openSelectModal(
                                  unmatchedDto,
                                  exIndex,
                                  unIndex,
                                  'formula_changeData'
                                )
                              "
                            >
                              <template #icon><EllipsisOutlined /></template>
                            </a-button>
                          </a-input-group>
                        </template>
                        <template v-else>
                          <a-input
                            v-model:value="unmatchedDto.changeData"
                            placeholder="值"
                            allow-clear
                          ></a-input>
                        </template>
                      </a-form-item>
                      <span
                        class="description width-80"
                        v-if="unmatchedDto.action === 'fill'"
                        >挂在字段</span
                      >
                      <a-form-item
                        name="controlData"
                        v-if="unmatchedDto.action === 'fill'"
                      >
                        <a-input-group compact style="display: flex">
                          <a-input
                            v-model:value="unmatchedDto.controlData"
                            placeholder="操控数据"
                            allow-clear
                          ></a-input>
                          <a-button
                            @click="
                              openSelectModal(
                                unmatchedDto,
                                exIndex,
                                unIndex,
                                'unmatched-controlData'
                              )
                            "
                          >
                            <template #icon><EllipsisOutlined /></template>
                          </a-button>
                        </a-input-group>
                      </a-form-item>
                      <span
                        class="description width-30"
                        v-if="unmatchedDto.action === 'fill'"
                        >上</span
                      >
                      <MinusCircleOutlined
                        class="m-t-8"
                        title="删除"
                        @click="
                          removeExecuteCondition(unIndex, exIndex, 'unmatched')
                        "
                      />
                      <CopyOutlined
                        class="m-t-8"
                        title="复制"
                        @click="
                          copyExecuteCondition(unIndex, exIndex, 'unmatched')
                        "
                      /> </a-space
                  ></a-timeline-item>
                </a-timeline>
              </div>
              <a-form-item style="margin-left: 8px">
                <a-button
                  type="dashed"
                  block
                  @click="addExecuteCondition(exIndex, 'unmatched')"
                >
                  <PlusOutlined />
                  添加执行语句
                </a-button>
              </a-form-item>
            </a-collapse-panel>
          </a-collapse>
        </a-form>
      </div>
    </a-modal>
    <FieldTree
      v-if="state.isShowFieldTreeModal"
      :isShowModal="state.isShowFieldTreeModal"
      :type="state.curFieldData.type"
      :specifyModules="state.specifyModules"
      :allowDataType="state.allowDataType"
      :rootNodeType="state.rootNodeType"
      :curModule="state.curModule"
      :params="
        state.isMultiple
          ? state.curExpress?.triggerFieldDatas
          : state.curFieldTreeNode
      "
      :isMultiple="state.isMultiple"
      :canSelectTable="
        state.curFieldData?.type !== 'dataField' &&
        !state.isMultiple &&
        !(
          state.curFieldData?.record?.action === 'changeValue' &&
          ['matched-controlData', 'unmatched-controlData'].includes(
            state.curFieldData?.type
          )
        )
      "
      @onSave="onSaveField"
      @onCloseModal="state.isShowFieldTreeModal = false"
    ></FieldTree>
    <FormulaModal
      v-if="state.isShowFormulaModal"
      :dataValue="state.curFieldData?.record?.changeData"
      :isShowModal="state.isShowFormulaModal"
      @onSave="onSaveFormulaData"
      @onCloseModal="state.isShowFormulaModal = false"
    ></FormulaModal>
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  toRefs,
  onMounted,
  watchEffect,
  computed,
  watch
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal, theme } from 'ant-design-vue';
import {
  CloseOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  EllipsisOutlined,
  CaretRightOutlined,
  EditOutlined,
  PlusCircleOutlined,
  DeleteOutlined,
  CopyOutlined,
  HolderOutlined
} from '@ant-design/icons-vue';
import {
  ConditionalDataSourceTypeData,
  ConditionalJointTypeData,
  ConditionalLogicalSymbolTypeData,
  ExecuteActionTypeData,
  ExecuteObjectTypeData,
  ConditionalResponderDto,
  IfConditionsDto,
  IfElseConfigDto,
  FieldInfoDto,
  ExecuteConditionsDto,
  ControlStyleData,
  IfGroupDto,
  ConditionalJointType,
  CatalogModuleInfoDto,
  FieldTreeSelectDto,
  ConditionsConfigDto,
  BaseInfoDto,
  AccountDto,
  ExecuteActionType,
  FontWeightStyleData,
  recordStatusData,
  TriggerTypeData,
  FieldTreeMultipleSelectDto
} from '@/model/account-model';
import { WithNil } from '@/model/basic-model';
import {
  ModuleDefaultSystemFields,
  RootTreeNodeType
} from '@/model/const/tree';
import { AccountHelper } from '@/utils/account-helper';
import { klona } from 'klona';
import { useAppStore } from '@/store/modules/app';
import Sortable from 'sortablejs';
import { isNil } from 'lodash-es';
import { SysOptions } from '@/model/const/sys_tree';

defineOptions({ name: 'IfConditions' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const props = defineProps({
  type: String,
  info: Object,
  curModule: Object,
  openModal: Boolean
});
const emits = defineEmits(['saveConfig']);
const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  configData: ConditionsConfigDto;
  isShowFieldTreeModal: boolean;
  curFieldData: { record: any; exIndex: number; index: number; type: string };
  allowDataType: WithNil<string[]>;
  specifyModules: string[];
  rootNodeType: RootTreeNodeType[];
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
  activeKey: number;
  isChangeHeader: boolean;
  ifMode: any;
  tableTreeData: IfConditionsDto[];
  expandedRowKeys: string[];
  isShowFormulaModal: boolean;
  sortableData: any;
  isMultiple: boolean;
  curExpress: WithNil<IfElseConfigDto>;
  isFullscreen: boolean;
  overlayStyle: any;
  bodyStyle: any;
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  configData: ConditionsConfigDto.create(),
  isShowFieldTreeModal: false,
  curFieldData: {} as any,
  allowDataType: null,
  specifyModules: [],
  rootNodeType: ['dictionaries', 'space', 'system'],
  curFieldTreeNode: null,
  activeKey: 0,
  isChangeHeader: false,
  ifMode: '',
  tableTreeData: [],
  expandedRowKeys: [],
  isShowFormulaModal: false,
  sortableData: null,
  isMultiple: false,
  curExpress: null,
  isFullscreen: false,
  overlayStyle: {},
  bodyStyle: {
    height: `70vh`,
    overflowY: 'auto'
  }
});

const constState = reactive({
  modeConst: ConditionalJointTypeData,
  dataSourceConst: ConditionalDataSourceTypeData,
  logicalConst: ConditionalLogicalSymbolTypeData,
  actionConst: ExecuteActionTypeData,
  exeObjectConst: ExecuteObjectTypeData,
  styleConst: ControlStyleData,
  fontWeightConst: FontWeightStyleData,
  recordStatusConst: recordStatusData,
  triggerConst: TriggerTypeData
});
const languageOptions = ref<any[]>([]);
const sysOptions = SysOptions;
const columns = [
  {
    title: '序号',
    dataIndex: 'index',
    key: 'index'
  },
  // {
  //   title: '数据源',
  //   dataIndex: 'dataSource',
  //   key: 'dataSource'
  // },
  {
    title: '数据字段',
    dataIndex: 'dataField',
    key: 'dataField'
  },
  {
    title: '运算符',
    dataIndex: 'logicalSymbol',
    key: 'logicalSymbol'
  },
  {
    title: '数据值',
    dataIndex: 'dataValue',
    key: 'dataValue'
  },
  {
    title: '操作',
    dataIndex: 'action',
    key: 'action'
  },
  {
    title: '类型',
    dataIndex: 'mode',
    key: 'mode',
    width: '80px'
    // customCell: (record: any, rowIndex: any, column: any) => {
    //   console.log(record, rowIndex, column);
    //   if (rowIndex === 0) {
    //     return { rowSpan: state.configData.ifElseList[0].ifList.length };
    //   } else {
    //     return { rowSpan: 0 };
    //   }
    // }
  }
];
const rowSelection = ref({
  // onChange: (
  //   selectedRowKeys: (string | number)[],
  //   selectedRows: IfConditionsDto[]
  // ) => {
  //   console.log(
  //     `selectedRowKeys: ${selectedRowKeys}`,
  //     'selectedRows: ',
  //     selectedRows
  //   );
  // },
  onSelect: (
    record: IfConditionsDto,
    selected: boolean,
    selectedRows: IfConditionsDto[]
  ) => {
    console.log(record, selected, selectedRows);
  },
  onSelectAll: (
    selected: boolean,
    selectedRows: IfConditionsDto[],
    changeRows: IfConditionsDto[]
  ) => {
    console.log(selected, selectedRows, changeRows);
  }
});
const gradientColor = ref(
  'linear-gradient(0deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 1) 100%)'
);
const projectInfo = computed(() => store.accountList[store.accountIndex]);
const modeFilter = (value: string) => {
  return constState.modeConst.find(e => e.Value === value)?.Text;
};
const calcColor = (dto: ExecuteConditionsDto) => {
  const str = dto.controlProps?.toLocaleLowerCase();
  if (str?.includes('color')) {
    return true;
  } else {
    return false;
  }
};
// 计算字段数据类型
const calcFieldType = (str: string) => {
  const findData = AccountHelper.findNodeDataByPointLevel(
    str,
    projectInfo.value
  );
  const sysStr = ModuleDefaultSystemFields.find(
    e => e.key === str.split('.')[1]
  );
  console.log('根据键值找到的数据', findData);
  if (findData?.data?.data_type) {
    if (findData.data.data_type === 'dtDateTime') {
      return findData.edit?.kind;
    } else {
      return findData.data.data_type;
    }
  } else if (sysStr) {
    return sysStr.field_type;
  } else {
    return 'dtString';
  }
};
// 计算字段显示类型
const calcType = (data: any) => {
  console.log('计算字段类型', data);
  if (
    data?.dataType === 'dtString' ||
    data?.dataField?.includes('workflow_state')
  ) {
    return 'custom-field';
  } else if (data?.dataType === 'dtBoolean') {
    return 'boolean';
  } else if (['dtInteger', 'dtFloat']?.includes(data?.dataType)) {
    return 'number';
  } else if (data?.dataType?.includes('ckDate')) {
    return 'date-picker';
  } else {
    return 'string';
  }
};
const calcDataValueSelectType = (data: any) => {
  console.log('calcDataValueSelectType', data);
  if (data?.dataField?.includes('uid') || data.dataType?.includes('ckDate')) {
    return 'system';
  } else if (data?.dataField?.includes('workflow_state')) {
    return 'workflow_state';
  } else {
    return 'field';
  }
};
const filterOption = (value: string, option: any) => {
  if (!languageOptions.value.length) return false;
  return option.value.toUpperCase().indexOf(value.toUpperCase()) !== -1;
};
const filterOption2 = (value: string, option: any) => {
  return option.value.toUpperCase().indexOf(value.toUpperCase()) !== -1;
};
const initSortable = () => {
  if (!state.configData.config) return;
  state.configData.config.ifElseList.forEach((e, i) => {
    const matchedSortableRef = document.getElementById(`matched-timeline-${i}`);
    const unmatchedSortableRef = document.getElementById(
      `unmatched-timeline-${i}`
    );
    if (matchedSortableRef) {
      Sortable.create(matchedSortableRef, {
        handle: '.exe-handler',
        animation: 150,
        group: {
          name: 'timeline',
          pull: true,
          put: true
        },
        onEnd(event) {
          if (event.from.id !== event.to.id) {
            let copyData = null;
            unmatchedSortableRef?.removeChild(
              unmatchedSortableRef.children[event.newIndex as number]
            );
            if (!isNil(event.oldIndex)) {
              copyData = klona(e.matchedList[event.oldIndex]);
              e.matchedList.splice(event.oldIndex, 1);
            }
            if (!isNil(event.newIndex) && copyData) {
              e.unmatchedList.splice(event.newIndex, 0, copyData);
            }
          } else {
            AccountHelper.DragEnd(event, e.matchedList, matchedSortableRef);
          }
          console.log('满足时间轴拖拽', event, e.matchedList, e.unmatchedList);
        }
      });
    }
    if (unmatchedSortableRef) {
      Sortable.create(unmatchedSortableRef, {
        handle: '.exe-handler',
        animation: 150,
        group: {
          name: 'timeline',
          pull: true,
          put: true
        },
        onEnd(event) {
          if (event.from.id !== event.to.id) {
            let copyData = null;
            matchedSortableRef?.removeChild(
              matchedSortableRef.children[event.newIndex as number]
            );
            if (!isNil(event.oldIndex)) {
              copyData = klona(e.unmatchedList[event.oldIndex]);
              e.unmatchedList.splice(event.oldIndex, 1);
            }
            if (!isNil(event.newIndex) && copyData) {
              e.matchedList.splice(event.newIndex, 0, copyData);
            }
          } else {
            AccountHelper.DragEnd(event, e.unmatchedList, unmatchedSortableRef);
          }
          console.log(
            '不满足时间轴拖拽',
            event,
            e.matchedList,
            e.unmatchedList
          );
        }
      });
    }
  });
};
onMounted(() => {});
watch(
  () => props.openModal,
  (currentValue, prevValue) => {
    console.log('watch监听props.openModal变化', currentValue, prevValue);
    if (currentValue !== null) {
      state.open = currentValue;
    }
    if (state.open) {
      initEditor();
    }
  },
  {
    immediate: true
  }
);
watchEffect(() => {});
function initEditor() {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  state.curModule = klona(props.curModule) as CatalogModuleInfoDto;
  console.log('当前模块', state.curModule);
  state.configData = klona(props.info) as ConditionsConfigDto;
  if (!state.configData?.config?.ifElseList?.length) {
    state.configData.config = ConditionalResponderDto.create();
    state.configData.config.ifElseList = [IfElseConfigDto.create()];
  }
  state.activeKey = 0;
  languageOptions.value =
    projectInfo.value.language_resources.map(e => {
      return {
        value: e.name,
        label: e.caption
      };
    }) || [];
  // initSortable();
}
function onModeChange(value: ConditionalJointType, item: IfConditionsDto) {
  // item.children?.forEach(e => {
  //   e.mode = value;
  // });
}
function onCollapseChange(key: string) {
  initSortable();
}
function addExpress() {
  if (!state.configData.config) return;
  const dto: any = IfElseConfigDto.create();
  AccountHelper.handleSameFields(
    'add',
    state.configData.config.ifElseList as any,
    dto,
    ['name']
  );
  state.configData.config.ifElseList.push(dto);
}
function copyExpress(express: IfElseConfigDto, index: number) {
  if (!state.configData.config) return;
  state.configData.config.ifElseList.splice(index, 0, klona(express));
}
function removeExpress(index: number) {
  if (!state.configData.config) return;
  state.configData.config.ifElseList.splice(index, 1);
}
function openTriggerFieldsModal(express: IfElseConfigDto) {
  state.curExpress = express;
  state.allowDataType = null;
  state.isShowFieldTreeModal = true;
  state.isMultiple = true;
  if (state.curModule && state.curModule.module) {
    state.specifyModules = [state.curModule.module.name];
  }
}
// function addIfGroup(group: IfElseConfigDto) {
//   const dto: any = IfGroupDto.create();
//   AccountHelper.handleSameFields(group.ifGroups as any, dto, ['groupName']);
//   group.ifGroups.push(dto);
// }
function addChildGroup(data: IfConditionsDto) {
  const dto = IfConditionsDto.create();
  if (!data.children) {
    data.children = [];
  }
  dto.index = `${data.index}.${(data.children.length + 1).toString()}`;
  data.children.push(dto);
  if (!state.expandedRowKeys.find(e => e === data.key)) {
    state.expandedRowKeys.push(data.key);
  }
  state.expandedRowKeys.push(dto.key);
  console.log(state.expandedRowKeys);
}
function removeChildGroup(
  express: IfElseConfigDto,
  data: IfConditionsDto,
  index: number
) {
  const parentIndex = data.index.slice(0, data.index.length - 2);
  const curIndex = Number(data.index.slice(data.index.length - 1));
  const predicate = (item: IfConditionsDto) => item.index === parentIndex;
  const foundItem = findDataInTree(express.ifList, predicate);
  if (foundItem) {
    foundItem.children?.splice(curIndex - 1, 1);
    if (foundItem.children && !foundItem.children?.length) {
      delete foundItem.children;
      foundItem.mode = null;
    }
  } else express.ifList.splice(curIndex - 1, 1);
  console.log(parentIndex, foundItem);
}
function findDataInTree(
  list: IfConditionsDto[],
  predicate: Fn
): WithNil<IfConditionsDto> {
  for (let i = 0; i < list.length; i++) {
    if (predicate(list[i])) {
      return list[i]; // 找到数据，返回该数据
    }
    if (list[i].children && list[i].children?.length) {
      const found = findDataInTree(
        list[i].children as IfConditionsDto[],
        predicate
      );
      if (found) return found; // 如果子数组中找到，返回该数据
    }
  }
  return null; // 未找到数据，返回null
}
function addIfCondition(index: number) {
  if (!state.configData.config) return;
  const dto = IfConditionsDto.create();
  const list = state.configData.config.ifElseList[index].ifList;
  dto.index = (list.length + 1).toString();
  list.push(dto);
}
function removeIfCondition(index: number, ifIndex: number) {
  if (!state.configData.config) return;
  state.configData.config.ifElseList[index].ifList.splice(ifIndex, 1);
}
function addExecuteCondition(index: number, type: string) {
  if (!state.configData.config) return;
  state.configData.config.ifElseList[index][
    type === 'matched' ? 'matchedList' : 'unmatchedList'
  ].push(ExecuteConditionsDto.create());
  initSortable();
}
function removeExecuteCondition(exeIndex: number, index: number, type: string) {
  if (!state.configData.config) return;
  state.configData.config.ifElseList[index][
    type === 'matched' ? 'matchedList' : 'unmatchedList'
  ].splice(exeIndex, 1);
  initSortable();
}
function copyExecuteCondition(exeIndex: number, index: number, type: string) {
  if (!state.configData.config) return;
  const dto = klona(
    state.configData.config.ifElseList[index][
      type === 'matched' ? 'matchedList' : 'unmatchedList'
    ][exeIndex]
  );
  state.configData.config.ifElseList[index][
    type === 'matched' ? 'matchedList' : 'unmatchedList'
  ].splice(exeIndex, 0, dto);
  initSortable();
}
function handleExecuteAction(
  value: ExecuteActionType,
  exeDto: ExecuteConditionsDto
) {
  switch (value) {
    case 'visible':
    case 'required':
    case 'readonly':
    case 'disabled':
      exeDto.changeData = false;
      break;
    case 'style':
      exeDto.changeData = null;
      break;
    case 'changeCaption':
      // exeDto.controlObject = ['edit-page'];
      break;
    case 'changeValue':
      break;
    default:
      break;
  }
}
function expandedRowsChange(expandedRows: string[]) {
  state.expandedRowKeys = expandedRows;
}
function onSaveFormulaData(dto: any) {
  console.log('onSaveFormulaData', dto);
  state.curFieldData.record.changeData = dto.data;
  state.curFieldData.record.params = dto.paramsList;
}
function openSelectModal(
  record: any,
  exIndex: number,
  index: number,
  type: string
) {
  if (type.includes('changeData')) {
    state.curFieldData = {
      record,
      exIndex,
      index,
      type
    };
    state.isShowFormulaModal = true;
  } else {
    const ifIndex = type.includes('controlData')
      ? index
      : Number(record.index.slice(record.index.length - 1));
    state.curFieldData = {
      record,
      exIndex,
      index: type.includes('controlData') ? index : ifIndex - 1,
      type
    };
    state.allowDataType = null;
    state.isShowFieldTreeModal = true;
    state.isMultiple = false;
    if (state.curModule && state.curModule.module) {
      state.specifyModules = [state.curModule.module.name];
    }
  }
}
function openFullScreenModal(e: any) {
  state.isFullscreen = !state.isFullscreen;
  state.overlayStyle = AccountHelper.fullScreen(
    e,
    state.isFullscreen,
    state.bodyStyle
  );
  if (!state.isFullscreen) {
    Object.assign(state.bodyStyle, {
      height: '70vh'
    });
  }
}
function removeTriggerFields(express: IfElseConfigDto, field: string) {
  express.triggerFields = express.triggerFields.filter(e => e !== field);
  express.triggerFieldDatas = express.triggerFieldDatas.filter(
    e => e.fullName !== field
  );
  state.curExpress = express;
}
function onSaveField(params: any) {
  console.log('接收选中项', params);
  if (!state.configData.config) return;
  if (state.isMultiple && state.curExpress) {
    state.curExpress.triggerFieldDatas = params.checkedDatas;
    state.curExpress.triggerFields = params.checkedDatas.map(e => e.fullName);
  } else {
    state.curFieldTreeNode = params;
    if (!state.configData.config.ifElseList.length || !state.curFieldData.type)
      return;
    switch (state.curFieldData.type) {
      case 'dataField':
        state.curFieldData.record.dataField =
          AccountHelper.createSplitFieldByPoint(params, true);
        state.curFieldData.record.dataType = calcFieldType(
          state.curFieldData.record.dataField
        );
        if (state.curFieldData.record.dataType === 'dtBoolean') {
          state.curFieldData.record.logicalSymbol = '==';
          state.curFieldData.record.dataValue = false;
        }
        if (params.item.name === 'workflow_state') {
          state.curFieldData.record.name = params.item.name;
          state.curFieldData.record.logicalSymbol = '==';
        }
        break;
      case 'dataValue':
        state.curFieldData.record.dataValue =
          AccountHelper.createSplitFieldByPoint(params, true);
        break;
      case 'matched-controlData':
      case 'unmatched-controlData':
        state.curFieldData.record.controlData =
          AccountHelper.createSplitFieldByPoint(params, true);
        if (state.curFieldData.record.action === 'formula') {
          state.curFieldData.record.fieldName = params.item.data?.field_name;
        }
        if (params.item?.data_type === 'module') {
          state.curFieldData.record.controlType = 'module';
        } else if (Object.hasOwnProperty.call(params.item, 'is_table')) {
          state.curFieldData.record.controlDataProps = params.item.is_table
            ? null
            : 'value';
          state.curFieldData.record.controlType = params.item.is_table
            ? 'childT'
            : 'mainT';
        } else if (!params.item?.fields?.length) {
          state.curFieldData.record.controlType = params.isTableField
            ? 'childF'
            : 'mainF';
        }
        state.curFieldData.record.params = {};
        state.curFieldData.record.params.dataType = calcFieldType(
          state.curFieldData.record.controlData
        );
        if (state.curFieldData.record.params.dataType === 'dtBoolean') {
          state.curFieldData.record.changeData = false;
        }
        console.log('controlData选择后', state.curFieldData);
        break;
      default:
        break;
    }
  }
}
function extractSqlData(s: WithNil<string>) {
  if (!s) return;
  const twoStrReg =
    /([\u4e00-\u9fa5]+)\s*\.\s*([\u4e00-\u9fa5\da-zA-Z\uffe5]+)/gu;
  const threeStrReg =
    /([\u4e00-\u9fa5]+)\s*\.\s*([\u4e00-\u9fa5]+)\s*\.\s*([\u4e00-\u9fa5\da-zA-Z\uffe5]+)/gu;
  let matchStrList: string[] = [];
  const twoMatch = s.match(twoStrReg);
  const threeMatch = s.match(threeStrReg);
  if (twoMatch?.length) {
    twoMatch.forEach(e => {
      const index = s.indexOf(e);
      let result = s.substring(index + e.length);
      if (matchStrList.indexOf(e) === -1 && !result.startsWith('.')) {
        matchStrList.push(e);
      }
    });
  }
  if (threeMatch?.length) {
    threeMatch.forEach(e => {
      if (matchStrList.indexOf(e) === -1) {
        matchStrList.push(e);
      }
    });
  }
  console.log('匹配后数组', matchStrList);
  return matchStrList;
}
function goBackOnly() {
  emits('saveConfig', null);
}
function goBackSave() {
  console.log('自动保存条件配置', state.configData);
  const list = state.configData.config?.ifElseList || [];
  state.configData.condition_name =
    list.length > 1 ? `${list[0]?.name}等` : list[0]?.name;
  list.forEach(e => {
    e.matchedList.forEach(m => {
      if (m.action === 'formula') {
        m.params = extractSqlData(m.changeData) || [];
      }
    });
  });
  emits('saveConfig', state.configData);
}
</script>
<style scoped lang="less">
:deep(.ant-timeline-item) {
  padding-bottom: 0px;
}
:deep(.ant-timeline-item-head) {
  margin-top: 4px;
}
:deep(.ant-checkbox-wrapper) {
  border: none;
}
.collapse-item {
  background: #f7f7f7;
  border-radius: 4px;
  margin-bottom: 24px;
  border: 0;
  overflow: hidden;
}
.description {
  display: block;
  margin-top: 5px;
}
.exe-handler {
  margin-top: 9px;
  cursor: pointer;
}
/* 顶部三列表单项：grid 布局，各占固定比例，不会互相挤压 */
.trigger-row {
  display: grid;
  grid-template-columns: 160px 1fr 2fr;
  gap: 12px 16px;
  align-items: start;
  margin-bottom: 4px;

  &__item {
    margin-bottom: 12px;

    &--field {
      min-width: 0;
    }

    :deep(.ant-form-item) {
      margin-bottom: 0;
    }

    :deep(.ant-select) {
      width: 100%;
    }
  }
}

/* 触发字段容器：tag 整齐网格排列 */
.trigger-field-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.trigger-field-btn {
  align-self: flex-start;
  padding: 0;
  height: auto;
  line-height: 1.4;
}

.trigger-field-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 6px;
  /* 最多显示3行，超出隐藏（可选，防字段过多把布局撑太高） */
  max-height: 72px;
  overflow-y: scroll;
  position: relative;
}

.trigger-field-tag {
  margin: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
