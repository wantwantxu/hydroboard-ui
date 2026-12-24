import * as L from 'leaflet'
import {Message} from 'element-ui'
import Vue from 'vue'
import { loadAuthImage } from '@/utils/authImage'
Vue.component(Message.name, Message)

class ForecastLayer {
  constructor(map) {
    this.map = map
    this.autoPlay = false
    this.type = '1006'
    this.clickStatus = true
    this.contourLayer = L.featureGroup().addTo(map)
    this.layerGroup = L.featureGroup().addTo(map)
    this.hour=24
  }

  clearLayer() {
    this.autoPlay = false
    this.clickStatus = false
    if (this.layerGroup) {
      this.layerGroup.clearLayers()
    }
    if (this.contourLayer) {
      this.contourLayer.clearLayers()
    }
  }

  initListener(callback) {
    this.clickStatus = true
    this.map.on('click', (e) => {
      if (this.clickStatus) {
        this.showLocate(e.latlng)
        callback(e)
      }
    })
  }

  showLocate(itm) {
    if (this.layerGroup) {
      this.layerGroup.clearLayers()
    }
    const point = [itm.lat, itm.lng]

    L.circleMarker(point, {
      radius: 15,
      color: 'red',
      dashArray: '8 8',
      dashSpeed: -30
    }).addTo(this.layerGroup).bringToFront()
  }

  async overlayContour(url, bringToBack) {
    if (this.contourLayer) {
      this.contourLayer.clearLayers()
    }
    const imageBounds = JSON.parse(window.dict.imageBounds[0].value)
    try {
      const blobUrl = await loadAuthImage(url)
      const layer = L.imageOverlay(blobUrl, imageBounds).addTo(this.contourLayer)
      if (bringToBack) layer.bringToBack()
    } catch (e) {
      Message.error(e.message || '预报等值面加载失败')
    }
  }

  showForecastContour(index) {
    if (index <= 0 || index >= 10) {
      index = 1
    } else {
      index = index + 1
    }
    let hour = index * 24
    this.hour=hour
    let wmsServices = JSON.parse(window.dict.wmsServices[0].value)
    this.overlayContour(wmsServices.ip+'/crontab/contour/get?hour=' + hour, false)
  }


  showMinuteForecastContour(time) {
    let wmsServices = JSON.parse(window.dict.wmsServices[0].value)
    this.overlayContour(wmsServices.ip+'/crontab/contour/getMinute?tm='+ time, true)
  }


  showHourForecastContour(time) {
    let wmsServices = JSON.parse(window.dict.wmsServices[0].value)
    this.overlayContour(wmsServices.ip+'/crontab/contour/getHourPng?tm='+ time, true)
  }

  showAccumulatedHoursForecastContour(time) {
    let wmsServices = JSON.parse(window.dict.wmsServices[0].value)
    this.overlayContour(wmsServices.ip+'/crontab/contour/getSumHourPng?tm='+ time, true)
  }

  showSumDayForecastContour(time) {
    let wmsServices = JSON.parse(window.dict.wmsServices[0].value)
    this.overlayContour(wmsServices.ip+'/crontab/contour/getSumDay?tm='+ time, true)
  }

}




export default ForecastLayer
