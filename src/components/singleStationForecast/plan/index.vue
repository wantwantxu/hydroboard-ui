<template>
  <div class="planDialogMask" @click.self="$emit('close')">
    <div class="planModelIndex bg-com">
      <div class="hd">
        <h3>
          <div class="name">方案管理</div>
          <el-button
            class="close"
            type="text"
            icon="el-icon-close"
            @click="$emit('close')"
          />
        </h3>
      </div>
      <div class="search-header">
        <div></div>
        <div @click="addRow" class="primaryPlainBtn">
          <i class="el-icon-plus"></i>
          <span>新增方案</span>
        </div>
      </div>

      <div style="height: calc(100% - 85px)">
        <el-table
          class="no-table-border"
          :data="tableData"
          height="100%"
          stripe
          style="width: 100%">

          <el-table-column type="index" label="序号" width="50"/>

          
          <el-table-column label="方案名称">
            <template slot-scope="scope">
              <el-input
                v-if="scope.row._editing"
                v-model="scope.row.name"
                size="mini"/>
              <span v-else>{{ scope.row.name }}</span>
            </template>
          </el-table-column>

          <!-- 操作列 -->
          <el-table-column label="操作" width="250">
            <template slot-scope="scope">
              <template v-if="scope.row._editing">
                <el-button type="primary" size="mini" @click="saveRow(scope.row)">保存</el-button>
                <el-button size="mini" @click="cancelEdit(scope.row)">取消</el-button>
              </template>
              <template v-else>
                <el-button size="mini" type="primary" @click="editRow(scope.row)">编辑</el-button>
                <el-button size="mini" type="danger" @click="del(scope.row)">删除</el-button>
              </template>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script>
import Api from "@/api";
export default {
  props: {
    options: {
      type: Object,
      required: true,
      default: () => ({})
    }
  },
  data() {
    return {
      queryForm: {
        objectsId: this.options.objectsId,
        modelId: this.options.modelId,
        name: ''
      },
      tableData: []
    };
  },
  mounted() {
    this.handleSearch();
  },
  methods: {
    handleSearch() {
      this.getTableList();
    },
    getTableList() {
      Api.getFcstPlanList(this.queryForm).then(res => {
        if (res.code === 200) {
          this.tableData = (res.result || []).map(r => ({ ...r, _editing: false }));
        }
      });
    },
    addRow() {

      if (this.tableData.some(item => item._editing)) {
        this.$message.warning("请先保存或取消正在编辑的方案！");
        return;
      }
      this.tableData.unshift({
        id: null,
        name: "",
        modelId: this.options.modelId,
        objectsId: this.objectsId,
        _editing: true
      });
    },
    editRow(row) {

      if (this.tableData.some(item => item._editing)) {
        this.$message.warning("请先保存或取消正在编辑的方案！");
        return;
      }
      row._editing = true;
    },
    cancelEdit(row) {
      if (!row.id) {

        this.tableData.splice(this.tableData.indexOf(row), 1);
      } else {
        row._editing = false;
      }
    },
    saveRow(row) {
      if (!row.name) {
        this.$message.error("方案名称不能为空！");
        return;
      }
      row.objectsId = this.options.objectsId;
      row.modelId = this.options.modelId;
      Api.savePlan(row).then(res => {
        if (res.code === 200) {
          this.$message.success("方案保存成功");
          row._editing = false;
          this.$emit('refresh');
          this.getTableList();
        }
      });
    },
    del(row) {
      this.$confirm('确定要进行删除操作吗？此操作不可恢复！', '温馨提示', {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        Api.getFcstPlanDelete(row.id).then(() => {
          this.$message.success('删除成功!');
          this.handleSearch();
        });
      });
    }
  }
};
</script>


<style lang="scss" scoped>
.planDialogMask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 1999;
}

.planModelIndex {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 600px;
  height: 500px;
  padding: 16px 18px;
  color: #334155;
  z-index: 1000;
  background: #ffffff !important;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.18);
  font-family: Inter, 'PingFang SC', 'Microsoft YaHei', sans-serif;

  .hd {
    > h3 {
      overflow: hidden;

      .name {
        float: left;
        font-size: 16px;
        font-family: Inter, 'PingFang SC', 'Microsoft YaHei', sans-serif;
        font-weight: 700;
        color: #0f172a;
      }

      .close {
        float: right;
        cursor: pointer;
        color: #64748b;
      }
    }
  }
}

.search-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  padding-bottom: 10px;
}

.search-form {
  display: flex;
  align-items: center;
}

.primaryPlainBtn {
  display: inline-flex;
  align-items: center;
  padding: 0 12px;
  height: 32px;
  line-height: 32px;
  color: #fff;
  background: #0284c7;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  font-size: 12px;
}

.primaryPlainBtn i {
  margin-right: 5px;
}

.primaryPlainBtn:hover {
  background: #0369a1;
  color: #fff;
}

.planModelIndex ::v-deep .el-button--primary {
  background: #0284c7;
  border-color: #0284c7;
  color: #fff;
}

.planModelIndex ::v-deep .el-button--danger {
  background: #e11d48;
  border-color: #e11d48;
  color: #fff;
}

.planModelIndex ::v-deep .el-input__inner {
  background: #fff;
  border-color: #cbd5e1;
  color: #0f172a;
}

.planModelIndex ::v-deep .el-table,
.planModelIndex ::v-deep .el-table th,
.planModelIndex ::v-deep .el-table tr,
.planModelIndex ::v-deep .el-table td {
  background: transparent !important;
  color: #334155 !important;
}
</style>
