<template>
  <div class="pop-base" :class="'pop-base'+visible">
    <div class="pop-hd" v-show="visible">
      <h3>
        <i class="el-icon-location-information"></i>
        {{address || '未知'}}
      </h3>
      <button class="pop-collapse" type="button" :title="visible ? '收起面板' : '展开面板'" @click.stop="toClose">
        <i class="el-icon-arrow-right" :class="{'is-open': !visible}"></i>
      </button>
    </div>
    <button v-if="!visible" class="pop-icon-btn" type="button" title="展开面板" @click.stop="toClose">
      <i class="el-icon-location-information"></i>
    </button>
   <div class="pop-base-nav" >
     <ul class="pop-tab" >

      <li :class="{active:tabCur===1}" @click="toRefresh(1)">逐时预报</li>
      <li :class="{active:tabCur===2}" @click="toRefresh(2)">逐日预报</li>
       <li :class="{active:tabCur===0}" @click="toRefresh(0)">分钟级预报</li>
    </ul>
    <div class="pop-tips">雨量(mm)</div>

    <div class="tab-chart">
      <div class="chart" ref="rtRainChatRef"/>
    </div>
   </div>
  </div>
</template>

<script type="text/ecmascript-6">

  import dayjs from 'dayjs'
  import {tdtToken} from '../map/leaflet/config/configMap'
  import RainChart from '../charts/RainChart'
  import Api from '../../api'

  export default {
    data() {
      return {
        data: [],
        chart: null,
        tabCur: 1,
        visible: true,
        address: '',
        lng:'',
        lat:''
      }
    },
    props: {
      ptimes:{
        type: String,
        default: ()=> []
      }
    },
    watch:{
      ptimes:{
        handler(val){
            console.log(val,'外部时间监听')
        },
        deep:true
      }
    },
    mounted() {

    },
    methods: {
      toClose() {
        this.visible = !this.visible
      },

      getGeocoder(lat, lng) {
        let postStr = JSON.stringify({ lon: lng,lat: lat,ver: 1 })
        Api.geocoder({ postStr: postStr, type: 'geocode',tk: tdtToken }).then((res) => {
          this.address = res.result.formatted_address
        })
      },

       getToggle(lat, lng){
        let myChart = this.$eCharts.init(this.$refs.rtRainChatRef)
        const rainChart = new RainChart()

        const chartOptions = rainChart.init({data: '' },{ max: ''}, [{ name: '雨量', type: 'bar', data: '' }])
        myChart.setOption(chartOptions)
        if (this.tabCur === 0) {
          this.drawMinute(lat, lng)
          return
        }
        if (this.tabCur === 1) {
          this.drawHour(lat, lng)
          return
        }
        if (this.tabCur === 2) {
          this.drawDay(this.lat,this.lng)
        }
      },

      toRefresh(type) {
        this.tabCur = type
        let myChart = this.$eCharts.init(this.$refs.rtRainChatRef)
        const rainChart = new RainChart()

        const chartOptions = rainChart.init(
          {
            data: ''
          },
          {
            max: ''
          },
          [
            {
              name: '雨量',
              type: 'bar',
              data: ''
            }
          ]
        )
        myChart.setOption(chartOptions)
        console.log('更新画布')
        const lng = this.lng ? this.lng : 105.592898
        const lat = this.lat ? this.lat : 30.532847
        if(type===0){
          this.drawMinute(lat, lng)
          return
        }
        if (type === 1) {
          this.drawHour(lat, lng)
          return
        }
        if (type === 2) {
          this.drawDay(lat, lng)
        }
      },

      getToggle(lat, lng){
        let myChart = this.$eCharts.init(this.$refs.rtRainChatRef)
        const rainChart = new RainChart()

        const chartOptions = rainChart.init(
          {
            data: ''
          },
          {
            max: ''
          },
          [
            {
              name: '雨量',
              type: 'bar',
              data: ''
            }
          ]
        )
        myChart.setOption(chartOptions)
        if(this.tabCur === 0){
          this.drawMinute(lat, lng)
          return
        }
        if (this.tabCur === 1) {
          this.drawHour(lat, lng)
          return
        }
        if (this.tabCur === 2) {
          this.drawDay(lat, lng)
        }
      },
      drawMinute(lat, lng) {
        this.lat = lat;
        this.lng = lng;

        Api.listXyRainMinute({y: this.lat, x: this.lng,hour:3}).then(response => {
          if (response.code === 200) {
            const result = response.result
            let maxYaxis = 0
            let datas = []
            let labels = []
            for (let i = 0; i < result.length; i++) {
              const item = result[i]
              datas.push(item.rain.toFixed(1))
              labels.push(dayjs(item.date).format('HH:mm')+'时')
            }
            for (let i = 0; i < result.length; i++) {
              const item = result[i]
              if (item.rain > 5) {
                console.log(item.rain)
                maxYaxis = null
                break
              } else {
                maxYaxis = 5
              }
            }
            let myChart = this.$eCharts.init(this.$refs.rtRainChatRef)
            const rainChart = new RainChart()
            const chartOptions = rainChart.init(
              {
                data: labels
              },
              {
                max: maxYaxis
              },
              [
                {
                  name: '雨量',
                  type: 'bar',
                  data: datas
                }
              ]
            )
            myChart.setOption(chartOptions)
          }
        })
      },
      drawHour(lat, lng) {
        this.lat = lat;
        this.lng = lng;

        Api.listXyRain({y: this.lat, x: this.lng,hour:72}).then(response => {
          if (response.code === 200) {
            const result = response.result
            let maxYaxis = 0
            let datas = []
            let labels = []
            for (let i = 0; i < result.length; i++) {
              const item = result[i]
              datas.push(item.rain.toFixed(1))
              labels.push(dayjs(item.date).format('MM-DD HH')+'时')
            }
            for (let i = 0; i < result.length; i++) {
              const item = result[i]
              if (item.rain > 5) {
                console.log(item.rain)
                maxYaxis = null
                break
              } else {
                maxYaxis = 5
              }
            }
            let myChart = this.$eCharts.init(this.$refs.rtRainChatRef)
            const rainChart = new RainChart()
            const chartOptions = rainChart.init(
              {
                data: labels
              },
              {
                max: maxYaxis
              },
              [
                {
                  name: '雨量',
                  type: 'bar',
                  data: datas
                }
              ]
            )
            myChart.setOption(chartOptions)
          }
        })
      },

      async drawDay(lat, lng) {
        this.lat = lat;
        this.lng = lng;
        let result

        let type = 7;
        if(type==1||type==3) {
          result = [{
            'date': '24h',
            'rain': 0
          },
            {
              'date': '48h',
              'rain': 0
            },
            {
              'date': '72h',
              'rain': 0
            },

          ]
        }else {
          result = [{
            'date': '24h',
            'rain': 0
          },
            {
              'date': '48h',
              'rain': 0
            },
            {
              'date': '72h',
              'rain': 0
            },
            {
              'date': '96h',
              'rain': 0
            },
            {
              'date': '120h',
              'rain': 0
            },
            {
              'date': '144h',
              'rain': 0
            },
            {
              'date': '168h',
              'rain': 0
            }
          ]
        }
        await Api.listXyRain({y: this.lat, x: this.lng,hour:168}).then(res=>{
          for (let i = 0; i < res.result.length; i++) {
            let a1 = dayjs(dayjs(res.result[i].date).format('YYYY-MM-DD HH:mm:ss')).valueOf();
            switch (true){
              case a1 < dayjs(dayjs().format('YYYY-MM-DD HH')+':00:00').add(1,'day').valueOf():
                result[0]['rain'] += res.result[i].rain;
                break;
              case a1 < dayjs(dayjs().format('YYYY-MM-DD HH')+':00:00').add(2,'day').valueOf():
                result[1]['rain'] += res.result[i].rain;
                break;
              case a1 < dayjs(dayjs().format('YYYY-MM-DD HH')+':00:00').add(3,'day').valueOf():
                result[2]['rain'] += res.result[i].rain;
                break;
              case a1 < dayjs(dayjs().format('YYYY-MM-DD HH')+':00:00').add(4,'day').valueOf():
                result[3]['rain'] += res.result[i].rain;
                break;
              case a1 < dayjs(dayjs().format('YYYY-MM-DD HH')+':00:00').add(5,'day').valueOf():
                result[4]['rain'] += res.result[i].rain;
                break;
              case a1 < dayjs(dayjs().format('YYYY-MM-DD HH')+':00:00').add(6,'day').valueOf():
                result[5]['rain'] += res.result[i].rain;
                break;
              case a1 < dayjs(dayjs().format('YYYY-MM-DD HH')+':00:00').add(7,'day').valueOf():
                result[6]['rain'] += res.result[i].rain;
                break;
            }
          }
          console.log(result)
        })
        let maxYaxis = 0
        let datas = []
        let labels = []
        for (let i = 0; i < result.length; i++) {
          const item = result[i]
          datas.push(item.rain.toFixed(1))
          labels.push(item.date)
        }
        for (let i = 0; i < result.length; i++) {
          const item = result[i]
          if (item.rain > 5) {
            console.log(item.rain)
            maxYaxis = null
            break
          } else {
            maxYaxis = 5
          }
        }
        let myChart = this.$eCharts.init(this.$refs.rtRainChatRef)
        const rainChart = new RainChart()
        const chartOptions = rainChart.init(
          {
            data: labels
          },
          {
            max: maxYaxis
          },
          [
            {
              name: '雨量',
              type: 'bar',
              data: datas
            }
          ]
        )
        myChart.setOption(chartOptions)
      }

    }
  }
</script>

<style type="text/scss" lang="scss" scoped>

  .tab-chart {
    height: 300px;

    .chart {
      height: 100%;
    }
  }
  .pop-base {
    padding: 12px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
    background: var(--panel-bg, rgba(1, 16, 30, 0.72));
    border: 1px solid rgba(0, 255, 246, 0.35);
    backdrop-filter: blur(8px);
    border-radius: 4px;
    color: #fff;
    position: absolute;
    left: var(--panel-gap, 1.25rem);
    top: var(--panel-top, 6.25rem);
    z-index: 501;
    box-sizing: border-box;
    overflow: hidden;
    transition: width 0.32s cubic-bezier(0.4, 0, 0.2, 1),
                height 0.28s cubic-bezier(0.4, 0, 0.2, 1),
                padding 0.32s cubic-bezier(0.4, 0, 0.2, 1),
                border-radius 0.28s ease;

    .pop-hd {
      position: relative;
      height: 40px;
      display: flex;
      align-items: center;
      padding-right: 42px;
      box-sizing: border-box;

      h3 {
        flex: 1 1 auto;
        min-width: 0;
        margin: 0;
        color: #fff;
        font-size: 1.125rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;

        i {
          color: #00fff6;
          margin-right: 4px;
        }
      }

      .pop-collapse {
        position: absolute;
        right: 0;
        top: 50%;
        transform: translateY(-50%);
        width: 26px;
        height: 26px;
        padding: 0;
        border: 1px solid rgba(0, 255, 246, 0.35);
        border-radius: 50%;
        background: rgba(0, 255, 246, 0.08);
        color: rgba(0, 255, 246, 0.85);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        outline: none;
        transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;

        i {
          font-size: 12px;
          font-weight: 700;
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        &.is-open i {
          transform: rotate(180deg);
        }

        &:hover {
          background: rgba(0, 255, 246, 0.22);
          border-color: #00fff6;
          color: #fff;
        }
      }
    }

    .pop-tips {
      color: #00fff6;
      font-size: 15px;
      padding-left: 25px;
    }

    .pop-chart {
      height: 180px;

      & > .chart {
        height: 100%;
      }
    }
  }
  .pop-basetrue{
     width: 420px;
     .pop-base-nav{
        opacity: 1;
        visibility: visible;
        transition: opacity 0.22s ease 0.1s, visibility 0.22s ease 0.1s;
     }
  }
  .pop-basefalse{
     width: 44px;
     height: 44px;
     padding: 0;
     border-radius: 8px;

     .pop-icon-btn {
       position: absolute;
       inset: 0;
       width: 44px;
       height: 44px;
       padding: 0;
       border: none;
       border-radius: 8px;
       background: transparent;
       color: #00fff6;
       cursor: pointer;
       display: flex;
       align-items: center;
       justify-content: center;
       outline: none;

       i {
         font-size: 20px;
         line-height: 1;
       }

       &:hover {
         color: #7ffff8;
       }
     }

     .pop-base-nav{
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transition: opacity 0.22s ease, visibility 0.22s ease;
     }
  }

  .pop-tab {
    display: flex;
    flex-direction: row;
    margin: 10px 0 15px;
    padding-left: 25px;

    li {
      margin-right: 10px;
      height: 30px;
      border: 1px solid rgba(0, 255, 246, .1);
      background: rgba(0, 255, 246, .15);
      color: #00fff6;
      line-height: 30px;
      padding: 0 15px;
      border-radius: 3px;
      transition: all .5s;

      &.active {
        background: #fd0;
        border-color: #fd0;
        color: #333;
      }

      &:last-child {
        margin-right: 0;
      }
    }
  }
</style>
